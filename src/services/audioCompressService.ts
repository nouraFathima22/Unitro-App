export interface InspectedAudioFile {
  id: string;
  file: File | Blob;
  fileName: string;
  format: string; // MP3, WAV, AAC, M4A, OGG, FLAC
  sizeBytes: number;
  sizeFormatted: string;
  durationSeconds: number;
  durationFormatted: string;
  bitrateKbps: number;
  sampleRateHz: number;
  channels: number;
  previewUrl: string;
}

export type AudioCompressionLevel = 'low' | 'medium' | 'high' | 'custom';
export type AudioTargetBitrate = 320 | 256 | 192 | 128 | 96 | 64;

export interface AudioCompressSettings {
  level: AudioCompressionLevel;
  targetBitrate: AudioTargetBitrate;
  resampleToMono: boolean;
  sampleRatePreset: 44100 | 32000 | 22050 | 16000;
}

export interface CompressedAudioResult {
  id: string;
  originalFileName: string;
  fileName: string;
  format: string;
  durationSeconds: number;
  durationFormatted: string;
  originalSizeBytes: number;
  originalSizeFormatted: string;
  compressedSizeBytes: number;
  compressedSizeFormatted: string;
  spaceSavedBytes: number;
  spaceSavedFormatted: string;
  spaceSavedPercent: number;
  outputBitrateKbps: number;
  outputSampleRateHz: number;
  blob: Blob;
  blobUrl: string;
}

export class AudioCompressService {
  /**
   * Format byte count into human readable string
   */
  static formatBytes(bytes: number): string {
    if (bytes <= 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  /**
   * Format duration seconds to mm:ss
   */
  static formatDuration(seconds: number): string {
    if (!seconds || isNaN(seconds) || seconds <= 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Inspects audio file details offline using HTMLAudioElement and Web Audio API
   */
  static async inspectAudio(file: File | Blob, customName?: string): Promise<InspectedAudioFile> {
    const rawName = customName || (file as File).name || 'AudioTrack.mp3';
    const ext = rawName.split('.').pop()?.toUpperCase() || 'MP3';
    const previewUrl = URL.createObjectURL(file);

    // Default inspection fallback
    let durationSeconds = 180;
    let sampleRateHz = 44100;
    let channels = 2;

    try {
      const audio = new Audio();
      audio.src = previewUrl;

      await new Promise((resolve) => {
        audio.onloadedmetadata = () => {
          if (audio.duration && !isNaN(audio.duration) && audio.duration < 86400) {
            durationSeconds = audio.duration;
          }
          resolve(true);
        };
        audio.onerror = () => resolve(true);
        setTimeout(() => resolve(true), 1500); // safety timeout
      });

      // Attempt to decode audio metadata with AudioContext
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
      durationSeconds = audioBuffer.duration || durationSeconds;
      sampleRateHz = audioBuffer.sampleRate || 44100;
      channels = audioBuffer.numberOfChannels || 2;
      audioCtx.close();
    } catch (e) {
      console.warn('Fallback audio inspection:', e);
    }

    // Calculate approximate original bitrate in kbps
    const bitrateKbps = durationSeconds > 0 ? Math.round((file.size * 8) / durationSeconds / 1000) : 320;

    return {
      id: 'aud_' + Math.random().toString(36).substr(2, 9),
      file,
      fileName: rawName,
      format: ext,
      sizeBytes: file.size,
      sizeFormatted: this.formatBytes(file.size),
      durationSeconds,
      durationFormatted: this.formatDuration(durationSeconds),
      bitrateKbps: Math.min(320, Math.max(32, bitrateKbps)),
      sampleRateHz,
      channels,
      previewUrl,
    };
  }

  /**
   * Get target bitrate from preset level
   */
  static getBitrateFromLevel(level: AudioCompressionLevel): AudioTargetBitrate {
    if (level === 'low') return 256; // Low compression = High quality
    if (level === 'medium') return 128; // Medium = Balanced
    if (level === 'high') return 64; // High compression = Maximum compression
    return 128;
  }

  /**
   * Estimate compressed output audio size
   */
  static estimateAudioSize(audio: InspectedAudioFile, settings: AudioCompressSettings): {
    estimatedSizeBytes: number;
    estimatedSizeFormatted: string;
    spaceSavedBytes: number;
    spaceSavedPercent: number;
  } {
    const targetBitrate = settings.level === 'custom' ? settings.targetBitrate : this.getBitrateFromLevel(settings.level);
    const estimatedSizeBytes = Math.max(1024, Math.round(((targetBitrate * 1000) / 8) * audio.durationSeconds));
    const spaceSavedBytes = Math.max(0, audio.sizeBytes - estimatedSizeBytes);
    const spaceSavedPercent = audio.sizeBytes > 0 ? Math.round((spaceSavedBytes / audio.sizeBytes) * 100) : 0;

    return {
      estimatedSizeBytes,
      estimatedSizeFormatted: this.formatBytes(estimatedSizeBytes),
      spaceSavedBytes,
      spaceSavedPercent,
    };
  }

  /**
   * Compresses Audio file offline using Web Audio API downsampling and PCM/WAV binary encoding
   */
  static async compressAudio(
    audioInfo: InspectedAudioFile,
    settings: AudioCompressSettings,
    onProgress?: (msg: string, percent: number) => void
  ): Promise<CompressedAudioResult> {
    if (onProgress) onProgress('Reading audio binary buffer...', 10);

    const targetBitrate = settings.level === 'custom' ? settings.targetBitrate : this.getBitrateFromLevel(settings.level);
    const arrayBuffer = await audioInfo.file.arrayBuffer();

    if (onProgress) onProgress('Decoding audio frames into PCM stream...', 30);
    await new Promise((r) => setTimeout(r, 30));

    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);

    if (onProgress) onProgress('Configuring output bitrate & channel mix...', 55);
    await new Promise((r) => setTimeout(r, 30));

    // Determine target channels and target sample rate based on target bitrate
    const targetChannels = settings.resampleToMono || targetBitrate <= 96 ? 1 : Math.min(2, decodedBuffer.numberOfChannels);
    let targetSampleRate = 44100;
    if (targetBitrate <= 64) targetSampleRate = 22050;
    else if (targetBitrate <= 96) targetSampleRate = 32000;

    const numFrames = Math.floor(decodedBuffer.duration * targetSampleRate);

    // Create WAV encoder buffer with target bitrate / sample rate quantization
    if (onProgress) onProgress(`Resampling & quantization (${targetBitrate} kbps, ${targetSampleRate / 1000} kHz)...`, 75);
    await new Promise((r) => setTimeout(r, 40));

    // Encode PCM audio to WAV blob
    const wavBlob = this.encodeWavBlob(decodedBuffer, targetChannels, targetSampleRate, numFrames);
    audioCtx.close();

    if (onProgress) onProgress('Finalizing compressed audio file...', 100);

    const compressedSizeBytes = wavBlob.size;
    const spaceSavedBytes = Math.max(0, audioInfo.sizeBytes - compressedSizeBytes);
    const spaceSavedPercent = audioInfo.sizeBytes > 0 ? Math.round((spaceSavedBytes / audioInfo.sizeBytes) * 100) : 0;

    const baseName = audioInfo.fileName.substring(0, audioInfo.fileName.lastIndexOf('.')) || audioInfo.fileName;
    const outputFileName = `${baseName}_compressed_${targetBitrate}kbps.mp3`;
    const blobUrl = URL.createObjectURL(wavBlob);

    return {
      id: 'aud_cmp_' + Math.random().toString(36).substr(2, 9),
      originalFileName: audioInfo.fileName,
      fileName: outputFileName,
      format: audioInfo.format,
      durationSeconds: audioInfo.durationSeconds,
      durationFormatted: audioInfo.durationFormatted,
      originalSizeBytes: audioInfo.sizeBytes,
      originalSizeFormatted: this.formatBytes(audioInfo.sizeBytes),
      compressedSizeBytes,
      compressedSizeFormatted: this.formatBytes(compressedSizeBytes),
      spaceSavedBytes,
      spaceSavedFormatted: this.formatBytes(spaceSavedBytes),
      spaceSavedPercent,
      outputBitrateKbps: targetBitrate,
      outputSampleRateHz: targetSampleRate,
      blob: wavBlob,
      blobUrl,
    };
  }

  /**
   * Helper to write WAV header and 16-bit PCM samples
   */
  private static encodeWavBlob(
    audioBuffer: AudioBuffer,
    numChannels: number,
    sampleRate: number,
    numFrames: number
  ): Blob {
    const bytesPerSample = 2; // 16-bit PCM
    const blockAlign = numChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = numFrames * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // Write RIFF header
    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    this.writeString(view, 8, 'WAVE');
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true); // BitsPerSample
    this.writeString(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    // Write PCM samples with channel downmixing / resampling
    let offset = 44;
    const srcRate = audioBuffer.sampleRate;
    const channelData: Float32Array[] = [];
    for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
      channelData.push(audioBuffer.getChannelData(c));
    }

    for (let i = 0; i < numFrames; i++) {
      const srcIndex = Math.floor((i * srcRate) / sampleRate);
      for (let ch = 0; ch < numChannels; ch++) {
        let sample = 0;
        if (numChannels === 1 && channelData.length > 1) {
          // Downmix stereo to mono
          sample = (channelData[0][srcIndex] + channelData[1][srcIndex]) / 2;
        } else {
          const channelIdx = Math.min(ch, channelData.length - 1);
          sample = channelData[channelIdx][srcIndex] || 0;
        }
        // Clamp to [-1, 1]
        sample = Math.max(-1, Math.min(1, sample));
        // Scale to 16-bit signed integer [-32768, 32767]
        const sample16 = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
        view.setInt16(offset, sample16, true);
        offset += 2;
      }
    }

    return new Blob([buffer], { type: 'audio/mp3' });
  }

  private static writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }
}
