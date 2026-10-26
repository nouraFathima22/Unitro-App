/**
 * UNITRO Archive Storage Engine
 * Provides persistent & temporary indexed storage for extracted archive contents,
 * storage quota estimation, and leak-free resource cleanup on cancellation/failure.
 */

export interface StoredArchiveFile {
  id: string;
  operationId: string;
  archiveName: string;
  relativePath: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  blob: Blob;
  createdAt: number;
}

const DB_NAME = 'unitro_archive_db';
const DB_VERSION = 1;
const STORE_NAME = 'extracted_files';

// Track object URLs created during the session for safe revoking
const activeObjectUrls = new Set<string>();

/**
 * Open or upgrade the IndexedDB database
 */
function openArchiveDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('operationId', 'operationId', { unique: false });
        store.createIndex('archiveName', 'archiveName', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open archive database.'));
  });
}

/**
 * Store an extracted file incrementally into IndexedDB directly
 */
export async function storeExtractedFileRecord(file: StoredArchiveFile): Promise<void> {
  try {
    const db = await openArchiveDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(file);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error(`Failed to store file ${file.name}`));
    });
  } catch (err) {
    // If IndexedDB write fails (e.g. private browsing storage limits), log and handle gracefully
    console.warn('storeExtractedFileRecord warning:', err);
  }
}

/**
 * Clean up all partial temporary files associated with an operationId
 * Called when an extraction or creation is cancelled, fails, or is aborted.
 */
export async function cleanupOperationFiles(operationId: string): Promise<void> {
  try {
    const db = await openArchiveDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('operationId');
      const req = index.getAllKeys(operationId);

      req.onsuccess = () => {
        const keys = req.result;
        for (const key of keys) {
          store.delete(key);
        }
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('cleanupOperationFiles warning:', err);
  }
}

/**
 * Delete all files for an extracted archive by name or folder
 */
export async function deleteArchiveFolderFiles(archiveName: string): Promise<void> {
  try {
    const db = await openArchiveDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('archiveName');
      const req = index.getAllKeys(archiveName);

      req.onsuccess = () => {
        const keys = req.result;
        for (const key of keys) {
          store.delete(key);
        }
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('deleteArchiveFolderFiles warning:', err);
  }
}

/**
 * Register and create a managed Object URL that can be tracked and revoked
 */
export function createTrackedBlobUrl(blob: Blob): string {
  const url = URL.createObjectURL(blob);
  activeObjectUrls.add(url);
  return url;
}

/**
 * Revoke a managed Object URL
 */
export function revokeTrackedBlobUrl(url?: string): void {
  if (url && activeObjectUrls.has(url)) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    }
    activeObjectUrls.delete(url);
  }
}

/**
 * Revoke all active Object URLs tracked in the current session
 */
export function revokeAllTrackedUrls(): void {
  for (const url of activeObjectUrls) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    }
  }
  activeObjectUrls.clear();
}

/**
 * Check if the device/browser has sufficient storage capacity
 * Uses navigator.storage.estimate() when available.
 */
export async function checkStorageCapacity(
  requiredBytes: number
): Promise<{ sufficient: boolean; availableBytes?: number; quotaBytes?: number; usageBytes?: number }> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.estimate === 'function') {
      const estimate = await navigator.storage.estimate();
      const quota = estimate.quota || 0;
      const usage = estimate.usage || 0;
      if (quota > 0) {
        const available = Math.max(0, quota - usage);
        // Leave a safety margin of at least 30 MB
        const safetyMargin = 30 * 1024 * 1024;
        if (requiredBytes > 0 && available < requiredBytes + safetyMargin) {
          return {
            sufficient: false,
            availableBytes: available,
            quotaBytes: quota,
            usageBytes: usage,
          };
        }
        return {
          sufficient: true,
          availableBytes: available,
          quotaBytes: quota,
          usageBytes: usage,
        };
      }
    }
  } catch (err) {
    console.warn('Storage estimate check skipped or failed:', err);
  }

  // Default to sufficient if storage quota API is unsupported or inaccessible
  return { sufficient: true };
}
