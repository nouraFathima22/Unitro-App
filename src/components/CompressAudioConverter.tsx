import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Music,
  Upload,
  ArrowLeft,
  Play,
  Pause,
  Share2,
  Trash2,
  Download,
  Sliders,
  Sparkles,
  Zap,
  Edit3,
  Check,
  Volume2,
  Clock,
  Radio,
  HardDrive
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import {
  AudioCompressService,
  InspectedAudioFile,
  AudioCompressSettings,
  CompressedAudioResult,
  AudioTargetBitrate,
} from '../services/audioCompressService';

interface CompressAudioConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onAudioGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const CompressAudioConverter: React.FC<CompressAudioConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onAudioGenerated,
  triggerToast,
}) => {
  // Step 1: File Selection & Config, Step 2: Processing, Step 3: Success Screen
  const [step, setStep] = useState<number>(1);

  // Loaded Audio metadata
  const [audioData, setAudioData] = useState<InspectedAudioFile | null>(null);

  // Settings state
  const [settings, setSettings] = useState<AudioCompressSettings>({
    level: 'medium',
    targetBitrate: 128,
    resampleToMono: false,
    sampleRatePreset: 44100,
  });

  // Audio Preview Player state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Processing states
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressStage, setProgressStage] = useState<string>('Reading audio binary...');

  // Result state
  const [result, setResult] = useState<CompressedAudioResult | null>(null);

  // Rename modal
  const [isRenameOpen, setIsRenameOpen] = useState<boolean>(false);
  const [renamedName, setRenamedName] = useState<string>('');
  const [errorModal, setErrorModal] = useState<string | null>(null);

  // Handle File Upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const validExts = ['.mp3', '.wav', '.aac', '.m4a', '.ogg', '.flac'];
      const hasValidExt = validExts.some((ext) => file.name.toLowerCase().endsWith(ext));

      if (!file.type.startsWith('audio/') && !hasValidExt) {
        setErrorModal('Please select a valid audio file (MP3, WAV, AAC, M4A, OGG, FLAC).');
        return;
      }

      try {
        const inspected = await AudioCompressService.inspectAudio(file);
        setAudioData(inspected);
        triggerToast(`Loaded "${inspected.fileName}"`);
      } catch (err: any) {
        setErrorModal(err.message || 'Error inspecting audio file.');
      }
    }
  };

  // Drag & Drop
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      try {
        const inspected = await AudioCompressService.inspectAudio(file);
        setAudioData(inspected);
        triggerToast(`Loaded "${inspected.fileName}"`);
      } catch (err: any) {
        setErrorModal('Error reading dropped audio file.');
      }
    }
  };

  // Live Estimate
  const estimate = audioData
    ? AudioCompressService.estimateAudioSize(audioData, settings)
    : { estimatedSizeFormatted: '0 B', spaceSavedPercent: 0, spaceSavedBytes: 0 };

  // Audio Play / Pause toggle
  const togglePlay = () => {
    if (!audioPlayerRef.current) return;
    if (isPlaying) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlayerRef.current.play();
      setIsPlaying(true);
    }
  };

  // Execute Compression
  const handleCompressAudio = async () => {
    if (!audioData) return;
    if (isPlaying && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    }

    setIsCompressing(true);
    setStep(2);
    setProgress(10);
    setProgressStage('Initializing Web Audio PCM decoder...');

    try {
      const res = await AudioCompressService.compressAudio(audioData, settings, (msg, pct) => {
        setProgressStage(msg);
        setProgress(pct);
      });

      setResult(res);

      // Record into App state under UNITRO Files/Audio
      const fileRecord: ConvertedPdfFile = {
        id: res.id,
        name: res.fileName,
        category: 'Audio',
        size: res.compressedSizeFormatted,
        bytes: res.compressedSizeBytes,
        date: 'Just now',
        starred: false,
        pageCount: 1,
        pdfUrl: res.blobUrl,
        blob: res.blob,
      };
      onAudioGenerated(fileRecord);

      setTimeout(() => {
        setIsCompressing(false);
        setStep(3);
        triggerToast('Audio compressed successfully!');
      }, 300);
    } catch (err: any) {
      setErrorModal(err.message || 'Error compressing audio file.');
      setIsCompressing(false);
      setStep(1);
    }
  };

  // Rename result
  const handleRenameSave = () => {
    if (!renamedName.trim() || !result) return;
    const ext = result.fileName.split('.').pop();
    const finalName = renamedName.toLowerCase().endsWith(`.${ext}`) ? renamedName : `${renamedName}.${ext}`;
    setResult({ ...result, fileName: finalName });
    setIsRenameOpen(false);
    triggerToast(`Renamed to ${finalName}`);
  };

  const isDark = themeMode !== 'light';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fade-in">
      <div className={`border rounded-3xl max-w-xl w-full p-4 sm:p-6 space-y-5 shadow-2xl relative my-auto ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        {/* Header Bar */}
        <div className={`flex items-center justify-between border-b pb-4 ${
          isDark ? 'border-slate-800/80' : 'border-slate-100'
        }`}>
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-colors cursor-pointer ${
                isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-amber-950/40">
                <Music className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-extrabold text-base tracking-wide ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Compress Audio
                </h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Reduce audio file bitrate and size
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-colors cursor-pointer ${
              isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-500'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: FILE SELECTION & SETTINGS */}
        {step === 1 && (
          <div className="space-y-4">
            {!audioData ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="border-2 border-dashed border-amber-500/30 hover:border-amber-500 bg-slate-950/60 rounded-3xl p-6 text-center space-y-4 transition-all group"
              >
                <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform shadow-lg shadow-amber-950/30">
                  <Music className="w-7 h-7" />
                </div>

                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm text-white">Select Audio File</h4>
                  <p className="text-xs text-slate-400">
                    Supports MP3, WAV, AAC, M4A, OGG & FLAC
                  </p>
                </div>

                <label className="inline-flex px-5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-xs cursor-pointer shadow-lg shadow-amber-950/40 transition-all active:scale-95 items-center space-x-2">
                  <Upload className="w-4 h-4" />
                  <span>Choose Audio File</span>
                  <input
                    type="file"
                    accept="audio/*,.mp3,.wav,.aac,.m4a,.ogg,.flac"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Audio File Card with Preview Player */}
                <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 min-w-0">
                      <button
                        onClick={togglePlay}
                        className="w-10 h-10 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-lg transition-transform active:scale-95"
                      >
                        {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                      </button>
                      <div className="min-w-0">
                        <h4 className="font-extrabold text-xs text-white truncate">{audioData.fileName}</h4>
                        <div className="flex items-center space-x-2 text-[10px] text-slate-400 font-mono mt-0.5">
                          <span>{audioData.format}</span>
                          <span>•</span>
                          <span>{audioData.durationFormatted}</span>
                          <span>•</span>
                          <span>{audioData.sizeFormatted}</span>
                        </div>
                      </div>
                    </div>

                    <label className="text-[10px] text-amber-400 font-bold hover:underline cursor-pointer shrink-0">
                      Change
                      <input
                        type="file"
                        accept="audio/*,.mp3,.wav,.aac,.m4a,.ogg,.flac"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Audio Metadata Chips */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-900 text-center">
                    <div className="bg-slate-900/80 p-2 rounded-xl">
                      <span className="text-[9px] text-slate-400 block font-bold">Bitrate</span>
                      <span className="text-xs font-mono font-bold text-amber-400">
                        {audioData.bitrateKbps} kbps
                      </span>
                    </div>
                    <div className="bg-slate-900/80 p-2 rounded-xl">
                      <span className="text-[9px] text-slate-400 block font-bold">Sample Rate</span>
                      <span className="text-xs font-mono font-bold text-slate-300">
                        {(audioData.sampleRateHz / 1000).toFixed(1)} kHz
                      </span>
                    </div>
                    <div className="bg-slate-900/80 p-2 rounded-xl">
                      <span className="text-[9px] text-slate-400 block font-bold">Channels</span>
                      <span className="text-xs font-mono font-bold text-slate-300">
                        {audioData.channels === 1 ? 'Mono' : 'Stereo'}
                      </span>
                    </div>
                  </div>

                  {/* Hidden HTML Audio Element for Preview */}
                  <audio
                    ref={audioPlayerRef}
                    src={audioData.previewUrl}
                    onEnded={() => setIsPlaying(false)}
                    className="hidden"
                  />
                </div>

                {/* Compression Level Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                    <span>Compression Level</span>
                    <span className="text-amber-400 font-mono text-[10px]">
                      {settings.level === 'low'
                        ? 'Low (256 kbps)'
                        : settings.level === 'medium'
                        ? 'Medium (128 kbps)'
                        : settings.level === 'high'
                        ? 'High (64 kbps)'
                        : `Custom (${settings.targetBitrate} kbps)`}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'low', label: 'Low', desc: '256 kbps' },
                      { id: 'medium', label: 'Medium', desc: '128 kbps' },
                      { id: 'high', label: 'High', desc: '64 kbps' },
                      { id: 'custom', label: 'Custom', desc: 'Advanced' },
                    ].map((lvl) => (
                      <button
                        key={lvl.id}
                        onClick={() => {
                          const level = lvl.id as AudioCompressSettings['level'];
                          let bitrate: AudioTargetBitrate = 128;
                          if (level === 'low') bitrate = 256;
                          if (level === 'medium') bitrate = 128;
                          if (level === 'high') bitrate = 64;
                          setSettings((s) => ({ ...s, level, targetBitrate: bitrate }));
                        }}
                        className={`p-2.5 rounded-2xl border text-center transition-all active:scale-95 ${
                          settings.level === lvl.id
                            ? 'bg-amber-500/20 border-amber-500 text-white shadow-lg'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span className="font-extrabold text-xs block">{lvl.label}</span>
                        <span className="text-[9px] font-mono text-amber-300">{lvl.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Advanced Bitrate Settings */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-300 block">Output Bitrate</span>
                  <div className="grid grid-cols-6 gap-1">
                    {([320, 256, 192, 128, 96, 64] as AudioTargetBitrate[]).map((b) => (
                      <button
                        key={b}
                        onClick={() =>
                          setSettings((s) => ({ ...s, level: 'custom', targetBitrate: b }))
                        }
                        className={`py-2 rounded-xl border text-center transition-all ${
                          settings.targetBitrate === b
                            ? 'bg-amber-500/20 border-amber-500 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="font-mono text-xs font-bold block">{b}</span>
                        <span className="text-[8px] text-slate-500">kbps</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Estimated Size Banner */}
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    <div>
                      <span className="font-bold text-amber-300 block">Estimated Output</span>
                      <span className="text-[10px] text-slate-400">Save approx ~{estimate.spaceSavedPercent}%</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-sm text-white block">
                      {estimate.estimatedSizeFormatted}
                    </span>
                    <span className="text-[10px] text-amber-400 font-bold">
                      -{AudioCompressService.formatBytes(estimate.spaceSavedBytes)}
                    </span>
                  </div>
                </div>

                {/* Submit Compress Button */}
                <button
                  onClick={handleCompressAudio}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-slate-950 font-extrabold text-sm shadow-xl shadow-amber-950/50 transition-all active:scale-95 flex items-center justify-center space-x-2"
                >
                  <Zap className="w-4.5 h-4.5 fill-current" />
                  <span>Compress Audio Track Now</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: PROCESSING INDICATOR */}
        {step === 2 && (
          <div className="py-12 text-center space-y-6 animate-fade-in">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-amber-500/20 animate-ping" />
              <div className="w-20 h-20 rounded-full bg-amber-500/10 border-2 border-amber-500 flex items-center justify-center text-amber-400">
                <Music className="w-9 h-9 animate-bounce" />
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-extrabold text-base text-white">Compressing Audio...</h4>
              <p className="text-xs text-amber-300 font-mono">{progressStage}</p>
            </div>

            <div className="max-w-md mx-auto space-y-1.5">
              <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800 p-0.5">
                <div
                  className="bg-gradient-to-r from-amber-500 to-orange-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs font-mono text-slate-400 font-bold">{progress}% Completed</span>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS & RESULTS */}
        {step === 3 && result && (
          <div className="space-y-4 animate-fade-in">
            <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <Check className="w-6 h-6" />
              </div>

              <h4 className="font-extrabold text-sm text-white">Audio Compressed Successfully!</h4>
              <p className="text-xs text-slate-300">Saved inside UNITRO Files/Audio</p>

              {/* Stats Summary Box */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-amber-500/20">
                <div className="bg-slate-950/60 p-2 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-bold">Original</span>
                  <span className="text-xs font-mono font-bold text-slate-300">
                    {result.originalSizeFormatted}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-bold">Compressed</span>
                  <span className="text-xs font-mono font-bold text-amber-400">
                    {result.compressedSizeFormatted}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-bold">Saved</span>
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    {result.spaceSavedFormatted}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-bold">Bitrate</span>
                  <span className="text-xs font-mono font-bold text-orange-400">
                    {result.outputBitrateKbps} kbps
                  </span>
                </div>
              </div>
            </div>

            {/* Compressed Audio Player Bar */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 min-w-0">
                  <button
                    onClick={togglePlay}
                    className="w-10 h-10 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-lg transition-transform active:scale-95"
                  >
                    {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                  </button>
                  <div className="min-w-0">
                    <h5 className="font-extrabold text-xs text-white truncate">{result.fileName}</h5>
                    <p className="text-[10px] text-amber-400 font-mono">
                      {result.durationFormatted} • {result.compressedSizeFormatted}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    const a = document.createElement('a');
                    a.href = result.blobUrl;
                    a.download = result.fileName;
                    a.click();
                    triggerToast('Exporting compressed audio file...');
                  }}
                  className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs transition-all active:scale-95 flex items-center space-x-1 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
              </div>

              <audio
                ref={audioPlayerRef}
                src={result.blobUrl}
                onEnded={() => setIsPlaying(false)}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => {
                  setRenamedName(result.fileName);
                  setIsRenameOpen(true);
                }}
                className="py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold transition-all flex items-center justify-center space-x-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                <span>Rename</span>
              </button>

              <button
                onClick={() => {
                  if (navigator.share && result.blob) {
                    const file = new File([result.blob], result.fileName, {
                      type: result.blob.type || 'audio/mp3',
                    });
                    navigator.share({ files: [file], title: result.fileName });
                  } else {
                    triggerToast('Sharing link prepared.');
                  }
                }}
                className="py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold transition-all flex items-center justify-center space-x-1.5"
              >
                <Share2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Share</span>
              </button>

              <button
                onClick={() => {
                  setResult(null);
                  setAudioData(null);
                  setStep(1);
                  triggerToast('Deleted audio output.');
                }}
                className="py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-red-400 text-xs font-bold transition-all flex items-center justify-center space-x-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Rename File Modal */}
      {isRenameOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <h4 className="font-extrabold text-sm text-white">Rename Audio File</h4>
            <input
              type="text"
              value={renamedName}
              onChange={(e) => setRenamedName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setIsRenameOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleRenameSave}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Modal */}
      {errorModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 space-y-3 shadow-2xl text-center">
            <h4 className="font-extrabold text-sm text-red-400">Error</h4>
            <p className="text-xs text-slate-300">{errorModal}</p>
            <button
              onClick={() => setErrorModal(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-extrabold text-xs"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
