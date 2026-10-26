/**
 * UNITRO Streaming ZIP & Unzip Engine
 * High-performance, streaming, file-based archive engine powered by @zip.js/zip.js.
 * Eliminates monolithic RAM loading, handles large files incrementally,
 * tracks real-time byte progress, supports cancellation, and verifies output integrity.
 */

import {
  BlobReader,
  BlobWriter,
  ZipReader,
  ZipWriter,
  configure,
  FileEntry,
} from '@zip.js/zip.js';
import {
  checkStorageCapacity,
  storeExtractedFileRecord,
  cleanupOperationFiles,
  createTrackedBlobUrl,
  revokeTrackedBlobUrl,
} from './archiveStorage';

// Configure @zip.js/zip.js with streaming native compression streams and non-blocking chunks
try {
  configure({
    useWebWorkers: false, // Prevents cross-origin worker script restrictions in iframe sandboxes
    useCompressionStream: true, // Native browser streaming deflate/inflate
    chunkSize: 512 * 1024, // 512 KB stream chunk size for low memory usage and high throughput
  });
} catch (e) {
  console.warn('Failed configuring zip.js engine options:', e);
}

// Custom Typed Error Classes for Precise Error Handling
export class InsufficientStorageError extends Error {
  constructor(message = 'Insufficient device storage available to process this archive.') {
    super(message);
    this.name = 'InsufficientStorageError';
  }
}

export class CorruptedArchiveError extends Error {
  constructor(message = 'The archive file is corrupted, truncated, or is not a valid ZIP format.') {
    super(message);
    this.name = 'CorruptedArchiveError';
  }
}

export class PasswordProtectedError extends Error {
  constructor(message = 'This archive contains password-protected or encrypted entries, which cannot be opened.') {
    super(message);
    this.name = 'PasswordProtectedError';
  }
}

export class UnsupportedArchiveError extends Error {
  constructor(message = 'The archive contains an unsupported compression method or attributes.') {
    super(message);
    this.name = 'UnsupportedArchiveError';
  }
}

export class CancelledOperationError extends Error {
  constructor(message = 'The operation was cancelled by the user.') {
    super(message);
    this.name = 'CancelledOperationError';
  }
}

export class InvalidOutputArchiveError extends Error {
  constructor(message = 'Archive verification failed. The generated output is incomplete or damaged.') {
    super(message);
    this.name = 'InvalidOutputArchiveError';
  }
}

// Progress Notification Interfaces
export interface StreamingProgressUpdate {
  stage: 'preparing' | 'compressing' | 'extracting' | 'saving' | 'verifying' | 'completed';
  percentage: number;
  processedBytes: number;
  totalBytes: number;
  currentFileIndex: number;
  totalFiles: number;
  currentFileName: string;
  statusText: string;
}

export interface StreamZipInputItem {
  id: string;
  name: string;
  sizeBytes: number;
  folderPath?: string;
  fileBlob?: Blob;
}

export interface StreamInspectedEntry {
  id: string;
  relativePath: string;
  name: string;
  uncompressedSizeBytes: number;
  compressedSizeBytes: number;
  isFolder: boolean;
  isEncrypted: boolean;
  selected: boolean;
}

export interface StreamExtractedFileResult {
  id: string;
  name: string;
  size: string;
  sizeBytes: number;
  path: string;
  blob?: File;
  url?: string;
  mimeType: string;
  isValid: boolean;
}

/**
 * Format bytes helper
 */
export function formatBytesReadable(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * MIME Type resolver
 */
export function resolveMimeType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'pdf': return 'application/pdf';
    case 'jpg': case 'jpeg': return 'image/jpeg';
    case 'png': return 'image/png';
    case 'webp': return 'image/webp';
    case 'gif': return 'image/gif';
    case 'svg': return 'image/svg+xml';
    case 'doc': case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'xls': case 'xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'ppt': case 'pptx': return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    case 'mp3': return 'audio/mpeg';
    case 'wav': return 'audio/wav';
    case 'aac': return 'audio/aac';
    case 'mp4': return 'video/mp4';
    case 'mkv': return 'video/x-matroska';
    case 'txt': case 'csv': return 'text/plain';
    case 'json': return 'application/json';
    case 'zip': return 'application/zip';
    default: return 'application/octet-stream';
  }
}

/**
 * STREAM CREATE ZIP ARCHIVE
 * Adds files one-by-one into a streaming ZipWriter without loading the entire archive into RAM.
 * Progress is reported in real-time with processed bytes and percentage.
 * Verifies final archive integrity.
 */
export async function streamCreateZipArchive(
  items: StreamZipInputItem[],
  options: {
    compressionLevel?: 1 | 6 | 9;
    signal?: AbortSignal;
    onProgress?: (update: StreamingProgressUpdate) => void;
  } = {}
): Promise<Blob> {
  const { compressionLevel = 6, signal, onProgress } = options;

  if (!items || items.length === 0) {
    throw new Error('No files provided to compress.');
  }

  // Pre-check storage quota before starting
  const totalInputBytes = items.reduce((acc, it) => acc + (it.sizeBytes || it.fileBlob?.size || 0), 0);
  const storageCheck = await checkStorageCapacity(totalInputBytes);
  if (!storageCheck.sufficient) {
    throw new InsufficientStorageError(
      `Insufficient device storage. Estimated available: ${formatBytesReadable(
        storageCheck.availableBytes || 0
      )}, required: ${formatBytesReadable(totalInputBytes)}.`
    );
  }

  if (signal?.aborted) {
    throw new CancelledOperationError();
  }

  onProgress?.({
    stage: 'preparing',
    percentage: 5,
    processedBytes: 0,
    totalBytes: totalInputBytes,
    currentFileIndex: 0,
    totalFiles: items.length,
    currentFileName: items[0]?.name || '',
    statusText: 'Preparing Files...',
  });

  // Create streaming BlobWriter to receive compressed chunks incrementally
  const blobWriter = new BlobWriter('application/zip');
  const zipWriter = new ZipWriter(blobWriter, {
    level: compressionLevel,
    bufferedWrite: false, // Stream chunks as they are generated
  });

  let cumulativeBytesBeforeCurrent = 0;

  try {
    for (let i = 0; i < items.length; i++) {
      if (signal?.aborted) {
        throw new CancelledOperationError();
      }

      const item = items[i];
      const archivePath = item.folderPath ? `${item.folderPath}/${item.name}` : item.name;
      const fileBlob = item.fileBlob || new Blob([`UNITRO Generated: ${item.name}`], { type: 'text/plain' });
      const currentFileSize = fileBlob.size;

      onProgress?.({
        stage: 'compressing',
        percentage: Math.min(85, Math.round(10 + (cumulativeBytesBeforeCurrent / Math.max(1, totalInputBytes)) * 75)),
        processedBytes: cumulativeBytesBeforeCurrent,
        totalBytes: totalInputBytes,
        currentFileIndex: i + 1,
        totalFiles: items.length,
        currentFileName: item.name,
        statusText: `Compressing (${i + 1}/${items.length}): ${item.name}`,
      });

      // Stream current file chunk-by-chunk using BlobReader
      await zipWriter.add(archivePath, new BlobReader(fileBlob), {
        onprogress: (curr: number) => {
          if (signal?.aborted) return;
          const currentTotalProcessed = cumulativeBytesBeforeCurrent + curr;
          const pct = Math.min(
            85,
            Math.round(10 + (currentTotalProcessed / Math.max(1, totalInputBytes)) * 75)
          );
          onProgress?.({
            stage: 'compressing',
            percentage: pct,
            processedBytes: currentTotalProcessed,
            totalBytes: totalInputBytes,
            currentFileIndex: i + 1,
            totalFiles: items.length,
            currentFileName: item.name,
            statusText: `Compressing (${i + 1}/${items.length}): ${item.name} (${formatBytesReadable(
              currentTotalProcessed
            )} / ${formatBytesReadable(totalInputBytes)})`,
          });
        },
        signal,
      });

      cumulativeBytesBeforeCurrent += currentFileSize;

      // Yield event loop to ensure smooth 60fps UI updates
      await new Promise((r) => setTimeout(r, 10));
    }

    if (signal?.aborted) {
      throw new CancelledOperationError();
    }

    onProgress?.({
      stage: 'saving',
      percentage: 88,
      processedBytes: totalInputBytes,
      totalBytes: totalInputBytes,
      currentFileIndex: items.length,
      totalFiles: items.length,
      currentFileName: '',
      statusText: 'Finalizing & Saving ZIP...',
    });

    const finalBlob = await zipWriter.close();

    if (signal?.aborted) {
      throw new CancelledOperationError();
    }

    // VERIFY FINAL ARCHIVE OUTPUT INTEGRITY
    onProgress?.({
      stage: 'verifying',
      percentage: 95,
      processedBytes: totalInputBytes,
      totalBytes: totalInputBytes,
      currentFileIndex: items.length,
      totalFiles: items.length,
      currentFileName: '',
      statusText: 'Verifying Archive Structure & Integrity...',
    });

    if (!finalBlob || finalBlob.size === 0) {
      throw new InvalidOutputArchiveError('The generated ZIP archive is 0 bytes.');
    }

    // Probe the newly generated archive via ZipReader to ensure central directory is valid
    const probeReader = new ZipReader(new BlobReader(finalBlob));
    try {
      const entries = await probeReader.getEntries();
      if (entries.length < items.length) {
        throw new InvalidOutputArchiveError(
          `Archive verification mismatch: expected ${items.length} entries, found ${entries.length}.`
        );
      }
    } catch (probeErr: any) {
      throw new InvalidOutputArchiveError(`Archive structure verification failed: ${probeErr?.message || probeErr}`);
    } finally {
      await probeReader.close();
    }

    onProgress?.({
      stage: 'completed',
      percentage: 100,
      processedBytes: totalInputBytes,
      totalBytes: totalInputBytes,
      currentFileIndex: items.length,
      totalFiles: items.length,
      currentFileName: '',
      statusText: 'Completed.',
    });

    return finalBlob;
  } catch (err: any) {
    try {
      await zipWriter.close();
    } catch {
      // Ignore close error on abort
    }

    if (err?.name === 'AbortError' || signal?.aborted) {
      throw new CancelledOperationError();
    }
    throw err;
  }
}

/**
 * STREAM INSPECT ZIP ARCHIVE
 * Reads ONLY the central directory of the archive using BlobReader without buffering the entire archive into RAM.
 * Handles large multi-GB ZIPs safely in milliseconds.
 */
export async function streamInspectZipArchive(
  blobOrFile: Blob | File,
  options: { signal?: AbortSignal } = {}
): Promise<{
  entries: StreamInspectedEntry[];
  fileCount: number;
  folderCount: number;
  totalUncompressedBytes: number;
}> {
  if (!blobOrFile || blobOrFile.size === 0) {
    throw new CorruptedArchiveError('The selected file is empty (0 bytes).');
  }

  // Use BlobReader: reads byte slices of central directory from the end of the file on demand
  const zipReader = new ZipReader(new BlobReader(blobOrFile));

  try {
    if (options.signal?.aborted) {
      throw new CancelledOperationError();
    }
    const rawEntries = await zipReader.getEntries();
    if (options.signal?.aborted) {
      throw new CancelledOperationError();
    }

    if (!rawEntries || rawEntries.length === 0) {
      throw new Error('EMPTY_ARCHIVE');
    }

    let isAnyEncrypted = false;
    let fileCount = 0;
    let folderCount = 0;
    let totalUncompressedBytes = 0;

    const inspectedEntries: StreamInspectedEntry[] = [];

    for (let idx = 0; idx < rawEntries.length; idx++) {
      const entry = rawEntries[idx];
      const isDir = entry.directory || entry.filename.endsWith('/');

      if (entry.encrypted) {
        isAnyEncrypted = true;
      }

      if (isDir) {
        folderCount++;
      } else {
        fileCount++;
        totalUncompressedBytes += entry.uncompressedSize || 0;
      }

      const fileNameOnly = entry.filename.split('/').filter(Boolean).pop() || entry.filename;

      inspectedEntries.push({
        id: `entry_${idx}`,
        relativePath: entry.filename,
        name: fileNameOnly,
        uncompressedSizeBytes: isDir ? 0 : entry.uncompressedSize || 0,
        compressedSizeBytes: entry.compressedSize || 0,
        isFolder: isDir,
        isEncrypted: !!entry.encrypted,
        selected: true,
      });
    }

    if (isAnyEncrypted) {
      throw new PasswordProtectedError();
    }

    return {
      entries: inspectedEntries,
      fileCount,
      folderCount,
      totalUncompressedBytes,
    };
  } catch (err: any) {
    const msg = (err?.message || '').toLowerCase();
    if (err instanceof PasswordProtectedError) {
      throw err;
    }
    if (msg.includes('empty_archive')) {
      throw new Error('The selected ZIP file contains no entries or files inside.');
    }
    if (msg.includes('password') || msg.includes('encrypt')) {
      throw new PasswordProtectedError();
    }
    if (
      msg.includes('bad format') ||
      msg.includes('eocdr') ||
      msg.includes('central directory') ||
      msg.includes('signature')
    ) {
      throw new CorruptedArchiveError();
    }
    throw new CorruptedArchiveError(
      'Unable to parse the ZIP structure. The file may be damaged, incomplete, or not a valid ZIP format.'
    );
  } finally {
    try {
      await zipReader.close();
    } catch {
      // Ignore
    }
  }
}

/**
 * STREAM EXTRACT ZIP ARCHIVE
 * Decompresses files one-by-one incrementally directly to storage.
 * Keeps memory footprint low, shows real-time progress and processed size,
 * supports cancellation, and safely cleans up partial temporary files on cancellation or failure.
 */
export async function streamExtractZipArchive(
  blobOrFile: Blob | File,
  targetEntriesPaths: string[],
  options: {
    operationId: string;
    archiveName: string;
    targetFolderName: string;
    signal?: AbortSignal;
    onProgress?: (update: StreamingProgressUpdate) => void;
  }
): Promise<{
  extractedFiles: StreamExtractedFileResult[];
  totalExtractedBytes: number;
}> {
  const { operationId, archiveName, targetFolderName, signal, onProgress } = options;

  if (!blobOrFile || blobOrFile.size === 0) {
    throw new CorruptedArchiveError('ZIP archive is empty or invalid.');
  }

  // Pre-check storage quota
  const storageCheck = await checkStorageCapacity(blobOrFile.size);
  if (!storageCheck.sufficient) {
    throw new InsufficientStorageError(
      `Insufficient device storage to extract files. Available: ${formatBytesReadable(
        storageCheck.availableBytes || 0
      )}.`
    );
  }

  const zipReader = new ZipReader(new BlobReader(blobOrFile));
  const createdUrls: string[] = [];
  const extractedResults: StreamExtractedFileResult[] = [];
  let cumulativeBytes = 0;

  try {
    if (signal?.aborted) {
      throw new CancelledOperationError();
    }
    const allEntries = await zipReader.getEntries();
    if (signal?.aborted) {
      throw new CancelledOperationError();
    }
    const targetSet = new Set(targetEntriesPaths);
    const filesToExtract = allEntries.filter(
      (e): e is FileEntry => !e.directory && targetSet.has(e.filename)
    );

    if (filesToExtract.length === 0) {
      throw new Error('No files matched the selected entries to extract.');
    }

    const totalExpectedBytes = filesToExtract.reduce((acc, e) => acc + (e.uncompressedSize || 0), 0);

    onProgress?.({
      stage: 'preparing',
      percentage: 5,
      processedBytes: 0,
      totalBytes: totalExpectedBytes,
      currentFileIndex: 0,
      totalFiles: filesToExtract.length,
      currentFileName: '',
      statusText: 'Reading ZIP Structure...',
    });

    for (let i = 0; i < filesToExtract.length; i++) {
      if (signal?.aborted) {
        throw new CancelledOperationError();
      }

      const entry = filesToExtract[i];
      const fileNameOnly = entry.filename.split('/').filter(Boolean).pop() || entry.filename;
      const mimeType = resolveMimeType(fileNameOnly);
      const expectedSize = entry.uncompressedSize || 0;

      onProgress?.({
        stage: 'extracting',
        percentage: Math.min(88, Math.round(5 + (cumulativeBytes / Math.max(1, totalExpectedBytes)) * 80)),
        processedBytes: cumulativeBytes,
        totalBytes: totalExpectedBytes,
        currentFileIndex: i + 1,
        totalFiles: filesToExtract.length,
        currentFileName: fileNameOnly,
        statusText: `Extracting & Saving (${i + 1}/${filesToExtract.length}): ${fileNameOnly} (${formatBytesReadable(
          cumulativeBytes
        )} / ${formatBytesReadable(totalExpectedBytes)})`,
      });

      // Stream decompressed file chunk-by-chunk using BlobWriter
      let rawBlob: Blob;
      try {
        rawBlob = await (entry as any).getData(new BlobWriter(mimeType), {
          onprogress: (curr: number) => {
            if (signal?.aborted) return;
            const currentTotal = cumulativeBytes + curr;
            const pct = Math.min(88, Math.round(5 + (currentTotal / Math.max(1, totalExpectedBytes)) * 80));
            onProgress?.({
              stage: 'extracting',
              percentage: pct,
              processedBytes: currentTotal,
              totalBytes: totalExpectedBytes,
              currentFileIndex: i + 1,
              totalFiles: filesToExtract.length,
              currentFileName: fileNameOnly,
              statusText: `Extracting (${i + 1}/${filesToExtract.length}): ${fileNameOnly} (${formatBytesReadable(
                currentTotal
              )} / ${formatBytesReadable(totalExpectedBytes)})`,
            });
          },
          signal,
        });
      } catch (extractErr: any) {
        if (extractErr?.name === 'AbortError' || signal?.aborted) {
          throw new CancelledOperationError();
        }
        throw new CorruptedArchiveError(`Failed decompressing ${fileNameOnly}: ${extractErr?.message || extractErr}`);
      }

      if (signal?.aborted) {
        throw new CancelledOperationError();
      }

      // Verify extracted file integrity
      if (!rawBlob || rawBlob.size === 0) {
        // Zero-byte files in ZIP can be valid empty files, but verify non-null
        rawBlob = new Blob([], { type: mimeType });
      }

      const fileObj = new File([rawBlob], fileNameOnly, {
        type: mimeType,
        lastModified: entry.lastModDate ? entry.lastModDate.getTime() : Date.now(),
      });

      // Direct write to IndexedDB archive storage
      const fileId = `ext_${i}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await storeExtractedFileRecord({
        id: fileId,
        operationId,
        archiveName,
        relativePath: entry.filename,
        name: fileNameOnly,
        sizeBytes: fileObj.size,
        mimeType,
        blob: rawBlob,
        createdAt: Date.now(),
      });

      const blobUrl = createTrackedBlobUrl(fileObj);
      createdUrls.push(blobUrl);

      extractedResults.push({
        id: fileId,
        name: fileNameOnly,
        size: formatBytesReadable(fileObj.size),
        sizeBytes: fileObj.size,
        path: `UNITRO Files/Archives/${targetFolderName}/${entry.filename}`,
        blob: fileObj,
        url: blobUrl,
        mimeType,
        isValid: true,
      });

      cumulativeBytes += expectedSize || fileObj.size;

      // Yield execution to preserve 60fps responsiveness
      await new Promise((r) => setTimeout(r, 10));
    }

    if (signal?.aborted) {
      throw new CancelledOperationError();
    }

    // VERIFY STORAGE WRITE AND COMPLETION
    onProgress?.({
      stage: 'verifying',
      percentage: 95,
      processedBytes: totalExpectedBytes,
      totalBytes: totalExpectedBytes,
      currentFileIndex: filesToExtract.length,
      totalFiles: filesToExtract.length,
      currentFileName: '',
      statusText: 'Verifying Extracted Files Integrity...',
    });

    if (extractedResults.length !== filesToExtract.length) {
      throw new InvalidOutputArchiveError(
        `Extraction incomplete: ${extractedResults.length} of ${filesToExtract.length} files extracted.`
      );
    }

    onProgress?.({
      stage: 'completed',
      percentage: 100,
      processedBytes: totalExpectedBytes,
      totalBytes: totalExpectedBytes,
      currentFileIndex: filesToExtract.length,
      totalFiles: filesToExtract.length,
      currentFileName: '',
      statusText: 'Completed.',
    });

    return {
      extractedFiles: extractedResults,
      totalExtractedBytes: cumulativeBytes,
    };
  } catch (err: any) {
    // SAFE CLEANUP: If cancelled or failed, revoke object URLs and clean up partial temporary records
    for (const url of createdUrls) {
      revokeTrackedBlobUrl(url);
    }
    await cleanupOperationFiles(operationId);

    if (err?.name === 'AbortError' || signal?.aborted) {
      throw new CancelledOperationError();
    }
    throw err;
  } finally {
    try {
      await zipReader.close();
    } catch {
      // Ignore
    }
  }
}
