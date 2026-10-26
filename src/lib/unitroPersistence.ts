import { auth, db, storage } from './firebase';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  writeBatch,
  query,
  where,
} from 'firebase/firestore';
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';

export interface ChatAttachment {
  id: string;
  name: string;
  size: string;
  type: string;
  mimeType?: string;
  base64?: string;
  extractedText?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  attachments?: ChatAttachment[];
  linkedFile?: {
    id: string;
    name: string;
    size: string;
    downloadUrl?: string;
    storagePath?: string;
  };
}

export interface LinkedFileInfo {
  id: string;
  name: string;
  size: string;
  downloadUrl?: string;
  storagePath?: string;
  category?: 'PDFs' | 'Documents' | 'Images' | 'Archives' | 'Audio';
  type?: string;
  date?: string;
  createdAt?: string;
}

export interface UserChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  timestamp: string;
  ownerUid: string;
  messages: ChatMessage[];
  linkedFileIds: string[];
  linkedFiles?: LinkedFileInfo[];
}

export interface UserFileRecord {
  id: string;
  name: string;
  type: string;
  category: 'PDFs' | 'Documents' | 'Images' | 'Archives' | 'Audio';
  size: string;
  bytes: number;
  date: string;
  createdAt: string;
  updatedAt: string;
  storagePath?: string;
  downloadUrl?: string;
  ownerUid: string;
  chatId?: string | null;
  starred: boolean;
  blob?: Blob;
  pdfUrl?: string;
  path?: string;
}

// Format bytes to readable size
export const formatBytesToReadable = (bytes: number): string => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

// Parse size string (e.g. "2.4 MB") to bytes
export const parseReadableToBytes = (sizeStr: string): number => {
  if (!sizeStr) return 0;
  const parts = sizeStr.trim().split(/\s+/);
  const num = parseFloat(parts[0]) || 0;
  const unit = (parts[1] || 'B').toUpperCase();
  if (unit.startsWith('K')) return Math.round(num * 1024);
  if (unit.startsWith('M')) return Math.round(num * 1024 * 1024);
  if (unit.startsWith('G')) return Math.round(num * 1024 * 1024 * 1024);
  return Math.round(num);
};

// Determine category based on filename extension
export const detectFileCategory = (filename: string): 'PDFs' | 'Documents' | 'Images' | 'Archives' | 'Audio' => {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf') return 'PDFs';
  if (['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif', 'bmp'].includes(ext)) return 'Images';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'Archives';
  if (['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg'].includes(ext)) return 'Audio';
  return 'Documents';
};

// Determine MIME type
export const detectMimeType = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'pdf': return 'application/pdf';
    case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'doc': return 'application/msword';
    case 'md': return 'text/markdown';
    case 'txt': return 'text/plain';
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'zip': return 'application/zip';
    case 'mp3': return 'audio/mpeg';
    default: return 'application/octet-stream';
  }
};

// Helper to track permanently deleted file IDs per user to prevent resurrecting deleted files
export const getDeletedFileIds = (userId: string): Set<string> => {
  try {
    const raw = localStorage.getItem(`unitro_deleted_files_${userId}`);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr);
    }
  } catch {}
  return new Set();
};

export const markFileAsDeleted = (userId: string, fileId: string): void => {
  try {
    const set = getDeletedFileIds(userId);
    set.add(fileId);
    localStorage.setItem(`unitro_deleted_files_${userId}`, JSON.stringify(Array.from(set)));
    
    // Also mirror to guest set
    const guestSet = getDeletedFileIds('guest');
    guestSet.add(fileId);
    localStorage.setItem(`unitro_deleted_files_guest`, JSON.stringify(Array.from(guestSet)));
  } catch {}
};

// Legacy mock file IDs that must never be recreated or shown
const DUMMY_FILE_IDS = new Set(['1', '2', '3', '4', '5', '6']);

// Local storage caching helpers for offline-first resilience
const getLocalFilesCache = (userId: string): UserFileRecord[] => {
  try {
    const deletedIds = getDeletedFileIds(userId);
    const raw = localStorage.getItem(`unitro_files_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item) => item && !DUMMY_FILE_IDS.has(item.id) && !deletedIds.has(item.id));
      }
    }
  } catch (e) {
    console.warn('Error reading local files cache:', e);
  }
  return [];
};

const setLocalFilesCache = (userId: string, files: UserFileRecord[]) => {
  try {
    const deletedIds = getDeletedFileIds(userId);
    // Avoid serializing huge Blobs or deleted/dummy files to localStorage
    const storable = files
      .filter((f) => f && !DUMMY_FILE_IDS.has(f.id) && !deletedIds.has(f.id))
      .map((f) => {
        const { blob, ...rest } = f;
        return rest;
      });
    localStorage.setItem(`unitro_files_${userId}`, JSON.stringify(storable));
  } catch (e) {
    console.warn('Error saving local files cache:', e);
  }
};

const getLocalChatsCache = (userId: string): UserChatSession[] => {
  try {
    const raw = localStorage.getItem(`unitro_chats_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.warn('Error reading local chats cache:', e);
  }
  return [];
};

const setLocalChatsCache = (userId: string, chats: UserChatSession[]) => {
  try {
    // Strip heavy base64 strings from attachments before persisting to localStorage
    const storable = chats.map((c) => ({
      ...c,
      messages: (c.messages || []).map((m) => {
        if (!m.attachments || m.attachments.length === 0) return m;
        return {
          ...m,
          attachments: m.attachments.map(({ base64, ...attRest }) => attRest),
        };
      }),
    }));
    localStorage.setItem(`unitro_chats_${userId}`, JSON.stringify(storable));
  } catch (e) {
    console.warn('Error saving local chats cache:', e);
  }
};

// -------------------------------------------------------------
// FILE PERSISTENCE (Firestore + Firebase Storage)
// -------------------------------------------------------------

/**
 * Uploads a generated or uploaded file to Firebase Storage
 * and creates the corresponding metadata document in Firestore.
 */
export async function saveUserFile(
  userId: string,
  data: {
    id?: string;
    name: string;
    blob?: Blob;
    category?: 'PDFs' | 'Documents' | 'Images' | 'Archives' | 'Audio';
    size?: string;
    bytes?: number;
    chatId?: string | null;
    starred?: boolean;
  }
): Promise<UserFileRecord> {
  const fileId = data.id || `file_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const cleanName = data.name.trim() || 'Document.pdf';
  const category = data.category || detectFileCategory(cleanName);
  const mimeType = detectMimeType(cleanName);
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const isoStr = now.toISOString();

  let byteCount = data.bytes || 0;
  if (data.blob && !byteCount) {
    byteCount = data.blob.size;
  }
  const sizeStr = data.size || formatBytesToReadable(byteCount);

  let storagePath: string | undefined = undefined;
  let downloadUrl: string | undefined = undefined;
  let localBlobUrl: string | undefined = undefined;

  if (data.blob) {
    try {
      localBlobUrl = URL.createObjectURL(data.blob);
    } catch {
      // Ignored
    }
  }

  // If user is authenticated, perform Firebase Storage upload
  if (userId && userId !== 'guest') {
    if (data.blob) {
      try {
        const safeName = cleanName.replace(/[^a-zA-Z0-9._-]/g, '_');
        storagePath = `users/${userId}/files/${fileId}_${safeName}`;
        const fileRef = ref(storage, storagePath);

        const uploadResult = await uploadBytes(fileRef, data.blob, {
          contentType: mimeType,
          customMetadata: {
            ownerUid: userId,
            originalName: cleanName,
            category: category,
            chatId: data.chatId || '',
          },
        });

        downloadUrl = await getDownloadURL(uploadResult.ref);
      } catch (storageErr) {
        console.warn('Firebase Storage upload warning (fallback to direct reference):', storageErr);
      }
    }

    // Save metadata in Firestore: users/{userId}/files/{fileId}
    try {
      const fileDocRef = doc(db, `users/${userId}/files`, fileId);
      const firestorePayload: any = {
        id: fileId,
        name: cleanName,
        type: mimeType,
        category: category,
        size: sizeStr,
        bytes: byteCount,
        date: dateStr,
        createdAt: isoStr,
        updatedAt: isoStr,
        ownerUid: userId,
        chatId: data.chatId || null,
        starred: Boolean(data.starred),
        path: `UNITRO Files/${category}/${cleanName}`,
      };

      if (storagePath) firestorePayload.storagePath = storagePath;
      if (downloadUrl) firestorePayload.downloadUrl = downloadUrl;

      await setDoc(fileDocRef, firestorePayload, { merge: true });
    } catch (firestoreErr) {
      console.warn('Firestore file metadata write warning:', firestoreErr);
    }
  }

  const record: UserFileRecord = {
    id: fileId,
    name: cleanName,
    type: mimeType,
    category: category,
    size: sizeStr,
    bytes: byteCount,
    date: dateStr,
    createdAt: isoStr,
    updatedAt: isoStr,
    storagePath,
    downloadUrl: downloadUrl || localBlobUrl,
    ownerUid: userId || 'guest',
    chatId: data.chatId || null,
    starred: Boolean(data.starred),
    blob: data.blob,
    pdfUrl: downloadUrl || localBlobUrl,
    path: `UNITRO Files/${category}/${cleanName}`,
  };

  // Update local cache
  const currentCached = getLocalFilesCache(userId || 'guest');
  const filtered = currentCached.filter((f) => f.id !== fileId && f.name !== cleanName);
  setLocalFilesCache(userId || 'guest', [record, ...filtered]);

  return record;
}

/**
 * Permanently deletes a file from Firestore AND Firebase Storage.
 * Completely removes any references so the file is genuinely deleted.
 */
export async function deleteUserFile(
  userId: string,
  fileId: string,
  storagePath?: string
): Promise<void> {
  if (!fileId) return;

  const effectiveUid = auth.currentUser?.uid || (userId && userId !== 'guest' ? userId : null);

  // 1. Immediately register as deleted so no listener, cache, or restart can resurrect it
  if (effectiveUid) {
    markFileAsDeleted(effectiveUid, fileId);
  }
  markFileAsDeleted('guest', fileId);

  // 2. If user is authenticated, permanently delete from Firestore and Firebase Storage
  if (effectiveUid) {
    let targetStoragePath = storagePath;
    const fileDocRef = doc(db, `users/${effectiveUid}/files`, fileId);

    // Read doc first if storagePath is unknown, to ensure we find and delete the exact Storage object
    try {
      const snap = await getDoc(fileDocRef);
      if (snap.exists()) {
        const d = snap.data();
        if (!targetStoragePath && d.storagePath) {
          targetStoragePath = d.storagePath;
        }
        if (!targetStoragePath && d.downloadUrl) {
          try {
            const match = d.downloadUrl.match(/\/o\/([^?]+)/);
            if (match && match[1]) {
              targetStoragePath = decodeURIComponent(match[1]);
            }
          } catch {}
        }
      }
    } catch (e) {
      console.warn('Firestore getDoc before delete error:', e);
    }

    // Delete Firestore document
    try {
      await deleteDoc(fileDocRef);
    } catch (e) {
      console.warn('Firestore file delete error:', e);
    }

    // Clean up any legacy record in stored_files
    try {
      await deleteDoc(doc(db, `users/${effectiveUid}/stored_files`, fileId));
    } catch {
      // Ignored
    }

    // Delete physical file from Firebase Storage
    if (targetStoragePath) {
      try {
        const fileStorageRef = ref(storage, targetStoragePath);
        await deleteObject(fileStorageRef);
      } catch (storageErr: any) {
        if (storageErr?.code !== 'storage/object-not-found') {
          console.warn('Firebase Storage delete warning:', storageErr);
        }
      }
    }

    // Remove broken/orphaned file references in any saved chats
    try {
      const chatsColRef = collection(db, `users/${effectiveUid}/chats`);
      const chatSnaps = await getDocs(chatsColRef);
      for (const chatDoc of chatSnaps.docs) {
        const cData = chatDoc.data();
        let changed = false;
        let linkedIds = cData.linkedFileIds || [];
        let linkedFiles = cData.linkedFiles || [];

        if (linkedIds.includes(fileId)) {
          linkedIds = linkedIds.filter((id: string) => id !== fileId);
          changed = true;
        }
        if (linkedFiles.some((f: any) => f.id === fileId)) {
          linkedFiles = linkedFiles.filter((f: any) => f.id !== fileId);
          changed = true;
        }

        if (changed) {
          await setDoc(chatDoc.ref, { linkedFileIds: linkedIds, linkedFiles: linkedFiles }, { merge: true });
        }
      }
    } catch (chatErr) {
      console.warn('Clean up chat file references error:', chatErr);
    }
  }

  // 3. Update local caches to purge this file completely
  if (effectiveUid) {
    const cached = getLocalFilesCache(effectiveUid);
    setLocalFilesCache(effectiveUid, cached.filter((f) => f.id !== fileId));
  }
  const guestCached = getLocalFilesCache('guest');
  setLocalFilesCache('guest', guestCached.filter((f) => f.id !== fileId));
  try {
    localStorage.removeItem('unitro_files_list');
  } catch {}
}

/**
 * Subscribe to real-time updates of the user's files from Firestore.
 * Loads only authentic records from Firestore for this user.
 */
export function subscribeUserFiles(
  userId: string,
  onFilesUpdate: (files: UserFileRecord[]) => void
): () => void {
  const effectiveUid = auth.currentUser?.uid || (userId && userId !== 'guest' ? userId : null);
  if (!effectiveUid) {
    onFilesUpdate([]);
    return () => {};
  }

  const deletedIds = getDeletedFileIds(effectiveUid);

  // Read immediately from cache for instant zero-latency UI, but strictly filter deleted and dummy items
  const initialCache = getLocalFilesCache(effectiveUid).filter(
    (f) => !deletedIds.has(f.id) && !DUMMY_FILE_IDS.has(f.id)
  );
  if (initialCache.length > 0) {
    onFilesUpdate(initialCache);
  }

  const filesColRef = collection(db, `users/${effectiveUid}/files`);

  const unsubscribe = onSnapshot(
    filesColRef,
    (snapshot) => {
      const records: UserFileRecord[] = [];
      const currentDeleted = getDeletedFileIds(effectiveUid);

      snapshot.forEach((docSnap) => {
        if (currentDeleted.has(docSnap.id)) {
          return;
        }
        if (DUMMY_FILE_IDS.has(docSnap.id)) {
          return;
        }

        const d = docSnap.data();
        records.push({
          id: docSnap.id,
          name: d.name || 'Document.pdf',
          type: d.type || 'application/pdf',
          category: d.category || 'PDFs',
          size: d.size || '0 B',
          bytes: typeof d.bytes === 'number' ? d.bytes : parseReadableToBytes(d.size || '0 B'),
          date: d.date || 'Recently',
          createdAt: d.createdAt || new Date().toISOString(),
          updatedAt: d.updatedAt || d.createdAt || new Date().toISOString(),
          storagePath: d.storagePath,
          downloadUrl: d.downloadUrl,
          ownerUid: d.ownerUid || effectiveUid,
          chatId: d.chatId || null,
          starred: Boolean(d.starred),
          pdfUrl: d.downloadUrl,
          path: d.path || `UNITRO Files/${d.category || 'PDFs'}/${d.name || 'Document.pdf'}`,
        });
      });

      // Sort newest first
      records.sort((a, b) => {
        const tA = new Date(a.createdAt).getTime() || 0;
        const tB = new Date(b.createdAt).getTime() || 0;
        return tB - tA;
      });

      setLocalFilesCache(effectiveUid, records);
      onFilesUpdate(records);
    },
    (err) => {
      console.warn('Firestore files onSnapshot listener error (using cache):', err);
      const fallback = getLocalFilesCache(effectiveUid).filter(
        (f) => !getDeletedFileIds(effectiveUid).has(f.id) && !DUMMY_FILE_IDS.has(f.id)
      );
      onFilesUpdate(fallback);
    }
  );

  return unsubscribe;
}

/**
 * Directly fetches authentic user files from Firestore.
 * Avoids stale/outdated local caches and accurately queries existing records.
 */
export async function fetchUserFiles(userId: string): Promise<UserFileRecord[]> {
  const effectiveUid = auth.currentUser?.uid || (userId && userId !== 'guest' ? userId : null);
  if (!effectiveUid) {
    return [];
  }

  const deletedIds = getDeletedFileIds(effectiveUid);
  try {
    const filesColRef = collection(db, `users/${effectiveUid}/files`);
    const snapshot = await getDocs(filesColRef);
    const records: UserFileRecord[] = [];

    snapshot.forEach((docSnap) => {
      if (deletedIds.has(docSnap.id) || DUMMY_FILE_IDS.has(docSnap.id)) {
        return;
      }

      const d = docSnap.data();
      records.push({
        id: docSnap.id,
        name: d.name || 'Document.pdf',
        type: d.type || 'application/pdf',
        category: d.category || 'PDFs',
        size: d.size || '0 B',
        bytes: typeof d.bytes === 'number' ? d.bytes : parseReadableToBytes(d.size || '0 B'),
        date: d.date || 'Recently',
        createdAt: d.createdAt || new Date().toISOString(),
        updatedAt: d.updatedAt || d.createdAt || new Date().toISOString(),
        storagePath: d.storagePath,
        downloadUrl: d.downloadUrl,
        ownerUid: d.ownerUid || effectiveUid,
        chatId: d.chatId || null,
        starred: Boolean(d.starred),
        pdfUrl: d.downloadUrl,
        path: d.path || `UNITRO Files/${d.category || 'PDFs'}/${d.name || 'Document.pdf'}`,
      });
    });

    records.sort((a, b) => {
      const tA = new Date(a.createdAt).getTime() || 0;
      const tB = new Date(b.createdAt).getTime() || 0;
      return tB - tA;
    });

    setLocalFilesCache(effectiveUid, records);
    return records;
  } catch (err) {
    console.warn('Error in fetchUserFiles:', err);
    return [];
  }
}

// -------------------------------------------------------------
// CHAT HISTORY PERSISTENCE (Firestore + Local Cache)
// -------------------------------------------------------------

/**
 * Saves or updates a chat conversation in Firestore under users/{userId}/chats/{chatId}.
 */
export async function saveUserChatSession(
  userId: string,
  chat: UserChatSession
): Promise<void> {
  if (!chat.id) return;
  const owner = userId || 'guest';
  const nowIso = new Date().toISOString();

  // Strip any undefined or non-serializable fields before sending to Firestore
  const cleanMessages = (chat.messages || []).map((m) => {
    const cleanMsg: any = {
      id: m.id,
      sender: m.sender,
      text: m.text || '',
      timestamp: m.timestamp || '',
    };
    if (m.attachments && m.attachments.length > 0) {
      cleanMsg.attachments = m.attachments.map((att) => ({
        id: att.id,
        name: att.name,
        size: att.size,
        type: att.type,
        mimeType: att.mimeType || '',
      }));
    }
    if (m.linkedFile) {
      cleanMsg.linkedFile = {
        id: m.linkedFile.id,
        name: m.linkedFile.name,
        size: m.linkedFile.size,
        downloadUrl: m.linkedFile.downloadUrl || '',
        storagePath: m.linkedFile.storagePath || '',
      };
    }
    return cleanMsg;
  });

  const cleanPayload: any = {
    id: chat.id,
    title: chat.title || 'Conversation',
    createdAt: chat.createdAt || nowIso,
    updatedAt: nowIso,
    timestamp: chat.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ownerUid: owner,
    messages: cleanMessages,
    linkedFileIds: chat.linkedFileIds || [],
  };

  if (chat.linkedFiles && chat.linkedFiles.length > 0) {
    cleanPayload.linkedFiles = chat.linkedFiles.map((f) => ({
      id: f.id,
      name: f.name,
      size: f.size,
      downloadUrl: f.downloadUrl || '',
      storagePath: f.storagePath || '',
      category: f.category || 'Documents',
      type: f.type || '',
      date: f.date || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    }));
  }

  // If user is authenticated, sync to Firestore
  if (owner !== 'guest') {
    try {
      const chatDocRef = doc(db, `users/${owner}/chats`, chat.id);
      await setDoc(chatDocRef, cleanPayload, { merge: true });
    } catch (e) {
      console.warn('Firestore chat save warning:', e);
    }
  }

  // Update local cache
  const cached = getLocalChatsCache(owner);
  const filtered = cached.filter((c) => c.id !== chat.id);
  const updatedSession: UserChatSession = {
    ...cleanPayload,
    messages: chat.messages,
    linkedFiles: cleanPayload.linkedFiles || [],
  };
  setLocalChatsCache(owner, [updatedSession, ...filtered]);
}

/**
 * Fetches all saved chat sessions for the user from Firestore with local cache fallback.
 */
export async function fetchUserChats(userId: string): Promise<UserChatSession[]> {
  const owner = userId || 'guest';
  const cached = getLocalChatsCache(owner);

  if (owner === 'guest') {
    return cached;
  }

  try {
    const chatsColRef = collection(db, `users/${owner}/chats`);
    const snapshot = await getDocs(chatsColRef);
    const chats: UserChatSession[] = [];
    snapshot.forEach((docSnap) => {
      const d = docSnap.data();
      chats.push({
        id: docSnap.id,
        title: d.title || 'Conversation',
        createdAt: d.createdAt || new Date().toISOString(),
        updatedAt: d.updatedAt || d.createdAt || new Date().toISOString(),
        timestamp: d.timestamp || '',
        ownerUid: d.ownerUid || owner,
        messages: Array.isArray(d.messages) ? d.messages : [],
        linkedFileIds: Array.isArray(d.linkedFileIds) ? d.linkedFileIds : [],
        linkedFiles: Array.isArray(d.linkedFiles) ? d.linkedFiles : [],
      });
    });

    chats.sort((a, b) => {
      const tA = new Date(a.updatedAt || a.createdAt).getTime() || 0;
      const tB = new Date(b.updatedAt || b.createdAt).getTime() || 0;
      return tB - tA;
    });

    setLocalChatsCache(owner, chats);
    return chats;
  } catch (err) {
    console.warn('Error in fetchUserChats (using cache):', err);
    return cached;
  }
}

/**
 * Fetches a single chat session completely from Firestore, including all messages, timestamps, and linked generated files.
 */
export async function fetchSingleChatSession(
  userId: string,
  chatId: string
): Promise<UserChatSession | null> {
  if (!chatId) return null;
  const owner = userId || 'guest';

  // Check local cache first
  const cachedChats = getLocalChatsCache(owner);
  const cached = cachedChats.find((c) => c.id === chatId);

  if (owner === 'guest') {
    return cached || null;
  }

  try {
    const chatDocRef = doc(db, `users/${owner}/chats`, chatId);
    const snap = await getDoc(chatDocRef);
    if (snap.exists()) {
      const d = snap.data();
      const linkedFiles: LinkedFileInfo[] = Array.isArray(d.linkedFiles) ? [...d.linkedFiles] : [];

      // Also query files collection for any files associated with this chat
      try {
        const filesCol = collection(db, `users/${owner}/files`);
        const q = query(filesCol, where('chatId', '==', chatId));
        const fileSnap = await getDocs(q);
        const existingIds = new Set(linkedFiles.map((f: any) => f.id));
        fileSnap.forEach((fDoc) => {
          const fd = fDoc.data() as any;
          if (!existingIds.has(fDoc.id)) {
            linkedFiles.push({
              id: fDoc.id,
              name: fd.name || 'Generated Document',
              size: fd.size || '0 KB',
              downloadUrl: fd.downloadUrl || '',
              storagePath: fd.storagePath || '',
              category: fd.category || 'Documents',
              date: fd.date || '',
            });
          }
        });
      } catch (fileErr) {
        console.warn('Error querying chat linked files:', fileErr);
      }

      const session: UserChatSession = {
        id: snap.id,
        title: d.title || 'Conversation',
        createdAt: d.createdAt || new Date().toISOString(),
        updatedAt: d.updatedAt || d.createdAt || new Date().toISOString(),
        timestamp: d.timestamp || '',
        ownerUid: d.ownerUid || owner,
        messages: Array.isArray(d.messages) ? d.messages : [],
        linkedFileIds: Array.isArray(d.linkedFileIds) ? d.linkedFileIds : [],
        linkedFiles,
      };

      // Update local cache with complete session
      const filtered = cachedChats.filter((c) => c.id !== chatId);
      setLocalChatsCache(owner, [session, ...filtered]);
      return session;
    }
  } catch (err) {
    console.warn('Error fetching single chat session:', err);
  }

  return cached || null;
}

/**
 * Permanently deletes a chat conversation from Firestore and local cache.
 */
export async function deleteUserChatSession(
  userId: string,
  chatId: string
): Promise<void> {
  if (!chatId) return;
  const owner = userId || 'guest';

  if (owner !== 'guest') {
    try {
      const chatDocRef = doc(db, `users/${owner}/chats`, chatId);
      await deleteDoc(chatDocRef);
    } catch (e) {
      console.warn('Firestore chat delete error:', e);
    }
  }

  const cached = getLocalChatsCache(owner);
  const updated = cached.filter((c) => c.id !== chatId);
  setLocalChatsCache(owner, updated);
}

/**
 * Clears all chat history for the user in Firestore and local cache.
 */
export async function clearAllUserChats(userId: string): Promise<void> {
  const owner = userId || 'guest';

  if (owner !== 'guest') {
    try {
      const chatsColRef = collection(db, `users/${owner}/chats`);
      const snapshot = await getDocs(chatsColRef);
      const batch = writeBatch(db);
      snapshot.forEach((d) => {
        batch.delete(d.ref);
      });
      await batch.commit();
    } catch (e) {
      console.warn('Firestore batch clear error:', e);
    }
  }

  setLocalChatsCache(owner, []);
}

/**
 * Subscribes to the user's saved chats from Firestore in real-time.
 */
export function subscribeUserChats(
  userId: string,
  onChatsUpdate: (chats: UserChatSession[]) => void
): () => void {
  const owner = userId || 'guest';

  // Read immediately from cache for instant zero-latency UI
  const initialCache = getLocalChatsCache(owner);
  if (initialCache.length > 0) {
    onChatsUpdate(initialCache);
  }

  if (owner === 'guest') {
    onChatsUpdate(initialCache);
    return () => {};
  }

  const chatsColRef = collection(db, `users/${owner}/chats`);

  const unsubscribe = onSnapshot(
    chatsColRef,
    (snapshot) => {
      const chats: UserChatSession[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        chats.push({
          id: docSnap.id,
          title: d.title || 'Conversation',
          createdAt: d.createdAt || new Date().toISOString(),
          updatedAt: d.updatedAt || d.createdAt || new Date().toISOString(),
          timestamp: d.timestamp || '',
          ownerUid: d.ownerUid || owner,
          messages: Array.isArray(d.messages) ? d.messages : [],
          linkedFileIds: Array.isArray(d.linkedFileIds) ? d.linkedFileIds : [],
          linkedFiles: Array.isArray(d.linkedFiles) ? d.linkedFiles : [],
        });
      });

      // Sort newest updated first
      chats.sort((a, b) => {
        const tA = new Date(a.updatedAt || a.createdAt).getTime() || 0;
        const tB = new Date(b.updatedAt || b.createdAt).getTime() || 0;
        return tB - tA;
      });

      setLocalChatsCache(owner, chats);
      onChatsUpdate(chats);
    },
    (err) => {
      console.warn('Firestore chats onSnapshot error (using cache):', err);
      const fallback = getLocalChatsCache(owner);
      onChatsUpdate(fallback);
    }
  );

  return unsubscribe;
}
