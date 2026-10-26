export interface InspectedImageFile {
  id: string;
  file: File | Blob;
  fileName: string;
  format: 'JPG' | 'JPEG' | 'PNG' | 'WEBP' | 'IMAGE';
  sizeBytes: number;
  sizeFormatted: string;
  width: number;
  height: number;
  aspectRatio: number;
  previewUrl: string;
}

export type ImageCompressionLevel = 'low' | 'medium' | 'high' | 'custom';

export interface ImageCompressSettings {
  level: ImageCompressionLevel;
  customQualityPercent: number; // 10 to 100
  resolutionScale: 1 | 0.75 | 0.5 | 0.25; // 100%, 75%, 50%, 25%
  outputFormat: 'JPG' | 'PNG' | 'WEBP' | 'ORIGINAL';
}

export interface CompressedImageResult {
  id: string;
  originalFileName: string;
  fileName: string;
  format: string;
  originalSizeBytes: number;
  originalSizeFormatted: string;
  compressedSizeBytes: number;
  compressedSizeFormatted: string;
  spaceSavedBytes: number;
  spaceSavedFormatted: string;
  spaceSavedPercent: number;
  width: number;
  height: number;
  blob: Blob;
  blobUrl: string;
}

export class ImageCompressService {
  /**
   * Formats raw bytes to human readable string
   */
  static formatBytes(bytes: number): string {
    if (bytes <= 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  /**
   * Inspects an image file to get dimensions, format, and preview
   */
  static async inspectImage(file: File | Blob, customName?: string): Promise<InspectedImageFile> {
    const rawName = customName || (file as File).name || 'Image.jpg';
    const ext = rawName.split('.').pop()?.toUpperCase() || 'JPG';
    let format: InspectedImageFile['format'] = 'IMAGE';
    if (ext === 'JPG') format = 'JPG';
    else if (ext === 'JPEG') format = 'JPEG';
    else if (ext === 'PNG') format = 'PNG';
    else if (ext === 'WEBP') format = 'WEBP';
    else format = 'JPG';

    const previewUrl = URL.createObjectURL(file);

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          id: 'img_' + Math.random().toString(36).substr(2, 9),
          file,
          fileName: rawName,
          format,
          sizeBytes: file.size,
          sizeFormatted: this.formatBytes(file.size),
          width: img.naturalWidth || 1920,
          height: img.naturalHeight || 1080,
          aspectRatio: (img.naturalWidth || 1920) / (img.naturalHeight || 1080),
          previewUrl,
        });
      };
      img.onerror = () => {
        // Fallback default dimensions if load fails
        resolve({
          id: 'img_' + Math.random().toString(36).substr(2, 9),
          file,
          fileName: rawName,
          format,
          sizeBytes: file.size,
          sizeFormatted: this.formatBytes(file.size),
          width: 1920,
          height: 1080,
          aspectRatio: 1.77,
          previewUrl,
        });
      };
      img.src = previewUrl;
    });
  }

  /**
   * Calculate effective quality factor (0.10 to 1.0)
   */
  static getQualityFactor(settings: ImageCompressSettings): number {
    if (settings.level === 'low') return 0.88; // Low compression = High Quality
    if (settings.level === 'medium') return 0.68; // Balanced
    if (settings.level === 'high') return 0.38; // High compression = Low Quality
    return Math.max(0.10, Math.min(1.0, settings.customQualityPercent / 100));
  }

  /**
   * Estimate compressed output size based on quality & resolution scale
   */
  static estimateCompressedSize(images: InspectedImageFile[], settings: ImageCompressSettings): {
    estimatedSizeBytes: number;
    estimatedSizeFormatted: string;
    spaceSavedBytes: number;
    spaceSavedPercent: number;
  } {
    const totalOriginalBytes = images.reduce((acc, img) => acc + img.sizeBytes, 0);
    const qualityFactor = this.getQualityFactor(settings);
    const resFactor = settings.resolutionScale * settings.resolutionScale;

    // Empirical compression estimation factor for canvas re-encoding
    const effectiveMultiplier = qualityFactor * resFactor * 0.85;
    const estimatedSizeBytes = Math.max(1024, Math.round(totalOriginalBytes * effectiveMultiplier));
    const spaceSavedBytes = Math.max(0, totalOriginalBytes - estimatedSizeBytes);
    const spaceSavedPercent = totalOriginalBytes > 0 ? Math.round((spaceSavedBytes / totalOriginalBytes) * 100) : 0;

    return {
      estimatedSizeBytes,
      estimatedSizeFormatted: this.formatBytes(estimatedSizeBytes),
      spaceSavedBytes,
      spaceSavedPercent,
    };
  }

  /**
   * Compresses an image file completely offline using Canvas re-encoding
   */
  static async compressSingleImage(
    imgInfo: InspectedImageFile,
    settings: ImageCompressSettings,
    onProgress?: (message: string, percent: number) => void
  ): Promise<CompressedImageResult> {
    if (onProgress) onProgress(`Loading image element: ${imgInfo.fileName}...`, 15);

    const qualityFactor = this.getQualityFactor(settings);

    // Determine target MIME type
    let mimeType = 'image/jpeg';
    let targetExt = 'jpg';

    if (settings.outputFormat === 'PNG') {
      mimeType = 'image/png';
      targetExt = 'png';
    } else if (settings.outputFormat === 'WEBP') {
      mimeType = 'image/webp';
      targetExt = 'webp';
    } else if (settings.outputFormat === 'ORIGINAL') {
      if (imgInfo.format === 'PNG') {
        mimeType = 'image/png';
        targetExt = 'png';
      } else if (imgInfo.format === 'WEBP') {
        mimeType = 'image/webp';
        targetExt = 'webp';
      } else {
        mimeType = 'image/jpeg';
        targetExt = 'jpg';
      }
    }

    // Prepare Image object
    const imageElement = new Image();
    imageElement.src = imgInfo.previewUrl;

    await new Promise((resolve) => {
      if (imageElement.complete) resolve(true);
      else {
        imageElement.onload = () => resolve(true);
        imageElement.onerror = () => resolve(true);
      }
    });

    if (onProgress) onProgress('Configuring canvas resolution scaling...', 40);
    await new Promise((r) => setTimeout(r, 20));

    // Calculate canvas dimensions with resolution scaling
    const targetWidth = Math.max(16, Math.round((imageElement.naturalWidth || imgInfo.width) * settings.resolutionScale));
    const targetHeight = Math.max(16, Math.round((imageElement.naturalHeight || imgInfo.height) * settings.resolutionScale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not obtain 2D Canvas context.');

    // Enable high quality image smoothing
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Draw background white for transparent images converted to JPG
    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    }

    ctx.drawImage(imageElement, 0, 0, targetWidth, targetHeight);

    if (onProgress) onProgress('Encoding compressed binary payload...', 75);
    await new Promise((r) => setTimeout(r, 30));

    // Convert Canvas to Blob with requested quality
    const compressedBlob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Canvas blob generation failed.'));
        },
        mimeType,
        qualityFactor
      );
    });

    if (onProgress) onProgress('Finalizing image structure...', 100);

    const compressedSizeBytes = compressedBlob.size;
    const spaceSavedBytes = Math.max(0, imgInfo.sizeBytes - compressedSizeBytes);
    const spaceSavedPercent = imgInfo.sizeBytes > 0 ? Math.round((spaceSavedBytes / imgInfo.sizeBytes) * 100) : 0;

    const baseName = imgInfo.fileName.substring(0, imgInfo.fileName.lastIndexOf('.')) || imgInfo.fileName;
    const outputFileName = `${baseName}_compressed.${targetExt}`;
    const blobUrl = URL.createObjectURL(compressedBlob);

    return {
      id: 'cmp_' + Math.random().toString(36).substr(2, 9),
      originalFileName: imgInfo.fileName,
      fileName: outputFileName,
      format: targetExt.toUpperCase(),
      originalSizeBytes: imgInfo.sizeBytes,
      originalSizeFormatted: this.formatBytes(imgInfo.sizeBytes),
      compressedSizeBytes,
      compressedSizeFormatted: this.formatBytes(compressedSizeBytes),
      spaceSavedBytes,
      spaceSavedFormatted: this.formatBytes(spaceSavedBytes),
      spaceSavedPercent,
      width: targetWidth,
      height: targetHeight,
      blob: compressedBlob,
      blobUrl,
    };
  }
}
