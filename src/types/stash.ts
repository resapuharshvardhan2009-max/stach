export type FolderColorKey = 'lavender' | 'lime' | 'peach' | 'sky' | 'butter' | 'berry';

export type ThemeMode = 'light' | 'dark';

export type TabKey = 'stash' | 'folders' | 'search' | 'settings';

export type ItemKind = 'note' | 'file';

export interface Folder {
  id: string;
  name: string;
  emoji: string;
  color: FolderColorKey;
  createdAt: number;
}

export interface StashFileMeta {
  name: string;
  type: string;
  size: number;
}

export interface StashItem {
  id: string;
  kind: ItemKind;
  title: string;
  content: string;
  folderId: string | null;
  file?: StashFileMeta;
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface VaultPayload {
  folders: Folder[];
  items: StashItem[];
  hasCelebratedFirstSave: boolean;
}

export interface EncryptedBlob {
  iv: string;
  salt: string;
  iterations: number;
  ciphertext: string;
}

export interface StoredVaultMeta {
  version: number;
  isLocked: boolean;
  hasPassphrase: boolean;
  hasCelebratedFirstSave: boolean;
  /** Present when locked or when user enabled encryption */
  encrypted?: EncryptedBlob;
  /** Present only when unlocked / no passphrase set yet */
  plain?: VaultPayload;
  /** Map of itemId -> encrypted file metadata when locked (bytes live in IndexedDB) */
  encryptedFileIds?: string[];
  updatedAt: number;
}

export interface FolderColorStyle {
  key: FolderColorKey;
  label: string;
  swatch: string;
  tabBg: string;
  bodyBg: string;
  bodyBgDark: string;
  tabBgDark: string;
  tintCard: string;
  tintCardDark: string;
  accentText: string;
  accentTextDark: string;
  border: string;
  borderDark: string;
}
