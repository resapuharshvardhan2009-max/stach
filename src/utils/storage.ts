import type { EncryptedBlob, StoredVaultMeta, ThemeMode } from '../types/stash';

const VAULT_META_KEY = 'stash_vault_meta_v1';
const THEME_KEY = 'stash_theme_v1';
const DB_NAME = 'stash_files_db_v1';
const STORE_NAME = 'files';

export interface StoredFileRecord {
  id: string;
  encrypted: boolean;
  /** When unencrypted */
  buffer?: ArrayBuffer;
  /** When encrypted with passphrase */
  blob?: EncryptedBlob;
  mimeType: string;
  name: string;
}

function openFileDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveFileRecord(record: StoredFileRecord): Promise<void> {
  const db = await openFileDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save file'));
    };
  });
}

export async function getFileRecord(id: string): Promise<StoredFileRecord | null> {
  const db = await openFileDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredFileRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to read file'));
    };
  });
}

export async function listFileRecords(): Promise<StoredFileRecord[]> {
  const db = await openFileDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredFileRecord[]) ?? []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to list files'));
    };
  });
}

export async function deleteFileRecord(id: string): Promise<void> {
  const db = await openFileDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete file'));
    };
  });
}

export async function clearAllFileRecords(): Promise<void> {
  try {
    const db = await openFileDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to clear files'));
      };
    });
  } catch {
    // Ignore if IndexedDB is unavailable
  }
}

export function loadVaultMeta(): StoredVaultMeta | null {
  try {
    const raw = localStorage.getItem(VAULT_META_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredVaultMeta;
  } catch {
    return null;
  }
}

export function saveVaultMeta(meta: StoredVaultMeta): void {
  localStorage.setItem(VAULT_META_KEY, JSON.stringify(meta));
}

export function clearVaultMeta(): void {
  localStorage.removeItem(VAULT_META_KEY);
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage failures
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage failures
  }
}
