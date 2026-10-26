/**
 * UNITRO Shared Native Sharing Service
 * Standardized Android Web Share API wrapper for DOCX, PDF, ZIP archives, and documents.
 */

export interface ShareArchiveOptions {
  title: string;
  text?: string;
  file?: File | Blob;
  fileName?: string;
  mimeType?: string;
  savedPath?: string;
  fileListSummary?: Array<{ name: string; size: string }>;
  triggerToast?: (msg: string) => void;
  onError?: (errMessage: string) => void;
}

export async function shareNativeArchive({
  title,
  text,
  file,
  fileName,
  mimeType,
  savedPath,
  fileListSummary,
  triggerToast,
  onError,
}: ShareArchiveOptions): Promise<boolean> {
  // 1. Verify file presence and size
  if (!file) {
    const errMessage = 'File not found.';
    if (onError) onError(errMessage);
    else if (triggerToast) triggerToast(errMessage);
    return false;
  }

  if (file.size === 0) {
    const errMessage = 'File is empty (0 bytes).';
    if (onError) onError(errMessage);
    else if (triggerToast) triggerToast(errMessage);
    return false;
  }

  try {
    // Determine extension and default MIME type
    const resolvedFileName = fileName || title || 'Document';
    const ext = resolvedFileName.split('.').pop()?.toLowerCase() || '';

    let resolvedMime = mimeType;
    if (!resolvedMime) {
      if (ext === 'docx') {
        resolvedMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      } else if (ext === 'pdf') {
        resolvedMime = 'application/pdf';
      } else if (ext === 'zip') {
        resolvedMime = 'application/zip';
      } else if (ext === 'png') {
        resolvedMime = 'image/png';
      } else if (ext === 'jpg' || ext === 'jpeg') {
        resolvedMime = 'image/jpeg';
      } else {
        resolvedMime = 'application/octet-stream';
      }
    }

    // Always create a clean File object with explicit mime type and filename for Android share sheet
    const actualFile =
      file instanceof File && file.type === resolvedMime && file.name === resolvedFileName
        ? file
        : new File([file], resolvedFileName, {
            type: resolvedMime,
            lastModified: Date.now(),
          });

    // 2. Launch Android native Share Sheet if Web Share API is available
    if (typeof navigator !== 'undefined' && navigator.share) {
      let fileShareSupported = false;
      if (typeof navigator.canShare === 'function') {
        try {
          fileShareSupported = navigator.canShare({ files: [actualFile] });
        } catch {
          fileShareSupported = false;
        }
      } else {
        fileShareSupported = true;
      }

      if (fileShareSupported) {
        try {
          await navigator.share({
            title: title || resolvedFileName,
            text: text || `Shared ${resolvedFileName} from UNITRO`,
            files: [actualFile],
          });
          if (triggerToast) triggerToast(`${resolvedFileName} shared successfully`);
          return true;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            // User cancelled/dismissed native share sheet
            return false;
          }
          console.warn('Native file share failed, proceeding with fallback:', shareErr);
        }
      }
    }

    // 3. Fallback file download / share option
    const url = URL.createObjectURL(actualFile);
    const a = document.createElement('a');
    a.href = url;
    a.download = resolvedFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (triggerToast) triggerToast(`Saved ${resolvedFileName} to downloads`);
    return true;
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      return false;
    }
    console.warn('Native share error:', e);
    const failMessage = 'Unable to share document. Please try downloading directly.';
    if (onError) {
      onError(failMessage);
    } else if (triggerToast) {
      triggerToast(failMessage);
    }
    return false;
  }
}
