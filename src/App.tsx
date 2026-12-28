/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderPlus,
  Lock,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import type {
  Folder,
  FolderColorKey,
  ItemKind,
  StashFileMeta,
  StashItem,
  StoredVaultMeta,
  TabKey,
  ThemeMode,
  VaultPayload,
} from './types/stash';
import { DEFAULT_STARTER_FOLDERS } from './utils/constants';
import {
  decryptBytes,
  decryptJson,
  encryptBytes,
  encryptJson,
} from './utils/crypto';
import {
  createId,
  filterAndSortItems,
  getFolderCounts,
  isImageMime,
  removeFolderFromItems,
  shouldTriggerFirstSaveConfetti,
} from './utils/stashLogic';
import {
  clearAllFileRecords,
  clearVaultMeta,
  deleteFileRecord,
  getFileRecord,
  listFileRecords,
  loadTheme,
  loadVaultMeta,
  saveFileRecord,
  saveTheme,
  saveVaultMeta,
} from './utils/storage';
import { StickerFolder } from './components/StickerFolder';
import { ItemCard } from './components/ItemCard';
import { BottomNav } from './components/BottomNav';
import { FolderModal } from './components/FolderModal';
import { ItemModal } from './components/ItemModal';
import { ItemViewerModal } from './components/ItemViewerModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ConfettiBurst } from './components/ConfettiBurst';
import { LockScreen } from './components/LockScreen';
import { SettingsView } from './components/SettingsView';

function createInitialPayload(): VaultPayload {
  return {
    folders: DEFAULT_STARTER_FOLDERS.map((f) => ({ ...f })),
    items: [],
    hasCelebratedFirstSave: false,
  };
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [ready, setReady] = useState(false);

  // Vault state
  const [isLocked, setIsLocked] = useState(false);
  const [hasPassphrase, setHasPassphrase] = useState(false);
  const [folders, setFolders] = useState<Folder[]>(() =>
    DEFAULT_STARTER_FOLDERS.map((f) => ({ ...f }))
  );
  const [items, setItems] = useState<StashItem[]>([]);
  const [hasCelebratedFirstSave, setHasCelebratedFirstSave] = useState(false);
  const activePassphraseRef = useRef<string | null>(null);

  // Navigation & filter state
  const [activeTab, setActiveTab] = useState<TabKey>('stash');
  const [selectedFolderId, setSelectedFolderId] = useState<string | 'all' | 'unfiled'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'note' | 'file'>('all');

  // Modals & UI feedback
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StashItem | null>(null);
  const [viewingItemId, setViewingItemId] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [deleteFolderAlsoItems, setDeleteFolderAlsoItems] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Serious confirm dialog states
  const [pendingDeleteItem, setPendingDeleteItem] = useState<StashItem | null>(null);
  const [pendingDeleteFolder, setPendingDeleteFolder] = useState<Folder | null>(null);
  const [pendingWipeVault, setPendingWipeVault] = useState(false);
  const [pendingRemovePassphrase, setPendingRemovePassphrase] = useState(false);

  // Decrypted image preview object URLs
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const previewUrlsRef = useRef<Record<string, string>>({});

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 2400);
  }, []);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      Object.values(previewUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Load vault metadata on initial mount
  useEffect(() => {
    const stored = loadVaultMeta();
    if (!stored) {
      const initial = createInitialPayload();
      saveVaultMeta({
        version: 1,
        isLocked: false,
        hasPassphrase: false,
        hasCelebratedFirstSave: false,
        plain: initial,
        updatedAt: Date.now(),
      });
      setFolders(initial.folders);
      setItems(initial.items);
      setHasCelebratedFirstSave(false);
      setHasPassphrase(false);
      setIsLocked(false);
    } else if (stored.hasPassphrase && stored.encrypted) {
      setHasPassphrase(true);
      setHasCelebratedFirstSave(Boolean(stored.hasCelebratedFirstSave));
      setIsLocked(true);
      setFolders([]);
      setItems([]);
    } else if (stored.plain) {
      setHasPassphrase(false);
      setIsLocked(false);
      setFolders(stored.plain.folders);
      setItems(stored.plain.items);
      setHasCelebratedFirstSave(Boolean(stored.plain.hasCelebratedFirstSave));
    }
    setReady(true);
  }, []);

  // Load preview object URLs for image files when unlocked
  useEffect(() => {
    if (!ready || isLocked) return;
    let cancelled = false;

    async function loadPreviews() {
      const imageItems = items.filter(
        (item) => item.kind === 'file' && item.file && isImageMime(item.file.type)
      );
      const nextUrls: Record<string, string> = {};

      for (const item of imageItems) {
        if (previewUrlsRef.current[item.id]) {
          nextUrls[item.id] = previewUrlsRef.current[item.id];
          continue;
        }
        try {
          const rec = await getFileRecord(item.id);
          if (!rec) continue;
          let buffer: ArrayBuffer | undefined;
          if (rec.encrypted && rec.blob && activePassphraseRef.current) {
            buffer = await decryptBytes(rec.blob, activePassphraseRef.current);
          } else if (!rec.encrypted && rec.buffer) {
            buffer = rec.buffer;
          }
          if (buffer && !cancelled) {
            nextUrls[item.id] = URL.createObjectURL(
              new Blob([buffer], { type: rec.mimeType })
            );
          }
        } catch {
          // Skip broken preview silently
        }
      }

      if (cancelled) {
        Object.entries(nextUrls).forEach(([id, url]) => {
          if (!previewUrlsRef.current[id]) URL.revokeObjectURL(url);
        });
        return;
      }

      // Revoke stale URLs
      Object.entries(previewUrlsRef.current).forEach(([id, url]) => {
        if (!nextUrls[id]) URL.revokeObjectURL(url);
      });
      previewUrlsRef.current = nextUrls;
      setPreviewUrls(nextUrls);
    }

    loadPreviews();
    return () => {
      cancelled = true;
    };
  }, [items, isLocked, ready]);

  // Helper to persist vault changes (encrypted if passphrase active, plain otherwise)
  const persistVault = useCallback(
    async (
      nextFolders: Folder[],
      nextItems: StashItem[],
      nextCelebrated: boolean,
      passphraseOverride?: string | null
    ) => {
      const payload: VaultPayload = {
        folders: nextFolders,
        items: nextItems,
        hasCelebratedFirstSave: nextCelebrated,
      };
      const pass =
        passphraseOverride !== undefined
          ? passphraseOverride
          : activePassphraseRef.current;

      if (pass) {
        const encrypted = await encryptJson(payload, pass);
        const meta: StoredVaultMeta = {
          version: 1,
          isLocked: false,
          hasPassphrase: true,
          hasCelebratedFirstSave: nextCelebrated,
          encrypted,
          updatedAt: Date.now(),
        };
        saveVaultMeta(meta);
      } else {
        const meta: StoredVaultMeta = {
          version: 1,
          isLocked: false,
          hasPassphrase: false,
          hasCelebratedFirstSave: nextCelebrated,
          plain: payload,
          updatedAt: Date.now(),
        };
        saveVaultMeta(meta);
      }
    },
    []
  );

  // Derived data
  const folderMap = useMemo(() => {
    const map = new Map<string, Folder>();
    folders.forEach((f) => map.set(f.id, f));
    return map;
  }, [folders]);

  const folderCounts = useMemo(() => getFolderCounts(items), [items]);
  const unfiledCount = useMemo(
    () => items.filter((item) => item.folderId === null).length,
    [items]
  );

  const visibleItems = useMemo(
    () =>
      filterAndSortItems(items, {
        folderId: activeTab === 'search' ? 'all' : selectedFolderId,
        query: activeTab === 'search' ? searchQuery : '',
        kind: kindFilter,
      }),
    [items, activeTab, selectedFolderId, searchQuery, kindFilter]
  );

  const viewingItem = useMemo(
    () => (viewingItemId ? items.find((i) => i.id === viewingItemId) ?? null : null),
    [items, viewingItemId]
  );

  // Handlers
  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const handleOpenAddItem = () => {
    setEditingItem(null);
    setItemModalOpen(true);
  };

  const handleOpenNewFolder = () => {
    setEditingFolder(null);
    setFolderModalOpen(true);
  };

  const handleSaveFolder = async (data: {
    id?: string;
    name: string;
    emoji: string;
    color: FolderColorKey;
  }) => {
    let nextFolders: Folder[];
    if (data.id) {
      nextFolders = folders.map((f) =>
        f.id === data.id
          ? { ...f, name: data.name, emoji: data.emoji, color: data.color }
          : f
      );
      showToast(`Updated ${data.emoji} ${data.name}`);
    } else {
      const created: Folder = {
        id: createId('folder'),
        name: data.name,
        emoji: data.emoji,
        color: data.color,
        createdAt: Date.now(),
      };
      nextFolders = [...folders, created];
      showToast(`Added ${created.emoji} ${created.name}`);
    }
    setFolders(nextFolders);
    setFolderModalOpen(false);
    setEditingFolder(null);
    await persistVault(nextFolders, items, hasCelebratedFirstSave);
  };

  const handleConfirmDeleteFolder = async () => {
    if (!pendingDeleteFolder) return;
    const target = pendingDeleteFolder;
    const removedItems = deleteFolderAlsoItems
      ? items.filter((item) => item.folderId === target.id)
      : [];

    for (const item of removedItems) {
      if (item.kind === 'file') {
        await deleteFileRecord(item.id).catch(() => undefined);
      }
    }

    const nextFolders = folders.filter((f) => f.id !== target.id);
    const nextItems = removeFolderFromItems(items, target.id, deleteFolderAlsoItems);

    setFolders(nextFolders);
    setItems(nextItems);
    if (selectedFolderId === target.id) setSelectedFolderId('all');
    setPendingDeleteFolder(null);
    setFolderModalOpen(false);
    setEditingFolder(null);
    setDeleteFolderAlsoItems(false);
    await persistVault(nextFolders, nextItems, hasCelebratedFirstSave);
    showToast(`Deleted "${target.name}"`);
  };

  const handleSaveItem = async (payload: {
    id?: string;
    kind: ItemKind;
    title: string;
    content: string;
    folderId: string | null;
    pinned: boolean;
    file?: StashFileMeta;
    fileBuffer?: ArrayBuffer;
    removeExistingFile?: boolean;
  }) => {
    const now = Date.now();
    const itemId = payload.id ?? createId('item');

    // Save or remove binary file in IndexedDB
    if (payload.file && payload.fileBuffer) {
      if (activePassphraseRef.current) {
        const encryptedBlob = await encryptBytes(
          payload.fileBuffer,
          activePassphraseRef.current
        );
        await saveFileRecord({
          id: itemId,
          encrypted: true,
          blob: encryptedBlob,
          mimeType: payload.file.type,
          name: payload.file.name,
        });
      } else {
        await saveFileRecord({
          id: itemId,
          encrypted: false,
          buffer: payload.fileBuffer,
          mimeType: payload.file.type,
          name: payload.file.name,
        });
      }
      // Clear cached preview so fresh image loads
      if (previewUrlsRef.current[itemId]) {
        URL.revokeObjectURL(previewUrlsRef.current[itemId]);
        delete previewUrlsRef.current[itemId];
      }
    } else if (payload.removeExistingFile && payload.id) {
      await deleteFileRecord(payload.id).catch(() => undefined);
    }

    const previousCount = items.length;
    let nextItems: StashItem[];

    if (payload.id) {
      nextItems = items.map((existing) =>
        existing.id === payload.id
          ? {
              ...existing,
              kind: payload.kind,
              title: payload.title,
              content: payload.content,
              folderId: payload.folderId,
              pinned: payload.pinned,
              file: payload.file,
              updatedAt: now,
            }
          : existing
      );
    } else {
      const created: StashItem = {
        id: itemId,
        kind: payload.kind,
        title: payload.title,
        content: payload.content,
        folderId: payload.folderId,
        pinned: payload.pinned,
        file: payload.file,
        createdAt: now,
        updatedAt: now,
      };
      nextItems = [created, ...items];
    }

    const celebrate = shouldTriggerFirstSaveConfetti(
      hasCelebratedFirstSave,
      previousCount,
      nextItems.length
    );
    const nextCelebrated = hasCelebratedFirstSave || celebrate;

    setItems(nextItems);
    setHasCelebratedFirstSave(nextCelebrated);
    setItemModalOpen(false);
    setEditingItem(null);
    await persistVault(folders, nextItems, nextCelebrated);

    if (celebrate) {
      setShowConfetti(true);
    } else {
      showToast(payload.id ? 'Saved changes' : 'Tucked into your stash');
    }
  };

  const handleTogglePin = async (target: StashItem) => {
    const nextItems = items.map((item) =>
      item.id === target.id
        ? { ...item, pinned: !item.pinned, updatedAt: Date.now() }
        : item
    );
    setItems(nextItems);
    await persistVault(folders, nextItems, hasCelebratedFirstSave);
  };

  const handleConfirmDeleteItem = async () => {
    if (!pendingDeleteItem) return;
    const target = pendingDeleteItem;
    if (target.kind === 'file') {
      await deleteFileRecord(target.id).catch(() => undefined);
    }
    if (previewUrlsRef.current[target.id]) {
      URL.revokeObjectURL(previewUrlsRef.current[target.id]);
      delete previewUrlsRef.current[target.id];
    }
    const nextItems = items.filter((i) => i.id !== target.id);
    setItems(nextItems);
    setPendingDeleteItem(null);
    if (viewingItemId === target.id) setViewingItemId(null);
    await persistVault(folders, nextItems, hasCelebratedFirstSave);
    showToast('Deleted permanently');
  };

  const handleDownloadFile = async (target: StashItem) => {
    if (!target.file) return;
    try {
      const rec = await getFileRecord(target.id);
      if (!rec) {
        showToast('File data not found on this device.');
        return;
      }
      let buffer: ArrayBuffer | undefined;
      if (rec.encrypted && rec.blob && activePassphraseRef.current) {
        buffer = await decryptBytes(rec.blob, activePassphraseRef.current);
      } else if (!rec.encrypted && rec.buffer) {
        buffer = rec.buffer;
      }
      if (!buffer) {
        showToast('Could not read file.');
        return;
      }
      const url = URL.createObjectURL(new Blob([buffer], { type: rec.mimeType }));
      const link = document.createElement('a');
      link.href = url;
      link.download = target.file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      showToast('Download failed. Please try again.');
    }
  };

  // Re-encrypt all stored file records with a new passphrase (or decrypt if null)
  const reencryptAllFiles = async (
    oldPassphrase: string | null,
    newPassphrase: string | null
  ) => {
    const records = await listFileRecords().catch(() => []);
    for (const rec of records) {
      let plainBuffer: ArrayBuffer | undefined;
      if (rec.encrypted && rec.blob && oldPassphrase) {
        plainBuffer = await decryptBytes(rec.blob, oldPassphrase);
      } else if (!rec.encrypted && rec.buffer) {
        plainBuffer = rec.buffer;
      }
      if (!plainBuffer) continue;

      if (newPassphrase) {
        const blob = await encryptBytes(plainBuffer, newPassphrase);
        await saveFileRecord({
          id: rec.id,
          encrypted: true,
          blob,
          mimeType: rec.mimeType,
          name: rec.name,
        });
      } else {
        await saveFileRecord({
          id: rec.id,
          encrypted: false,
          buffer: plainBuffer,
          mimeType: rec.mimeType,
          name: rec.name,
        });
      }
    }
  };

  const handleSetPassphrase = async (newPassphrase: string) => {
    const previousPass = activePassphraseRef.current;
    await reencryptAllFiles(previousPass, newPassphrase);
    activePassphraseRef.current = newPassphrase;
    setHasPassphrase(true);
    await persistVault(folders, items, hasCelebratedFirstSave, newPassphrase);
  };

  const handleLockNow = async () => {
    if (!activePassphraseRef.current) {
      setActiveTab('settings');
      return;
    }
    await persistVault(
      folders,
      items,
      hasCelebratedFirstSave,
      activePassphraseRef.current
    );
    const stored = loadVaultMeta();
    if (stored) {
      saveVaultMeta({ ...stored, isLocked: true });
    }
    activePassphraseRef.current = null;
    // Wipe plaintext from memory and revoke object URLs
    Object.values(previewUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = {};
    setPreviewUrls({});
    setFolders([]);
    setItems([]);
    setViewingItemId(null);
    setItemModalOpen(false);
    setFolderModalOpen(false);
    setIsLocked(true);
  };

  const handleUnlock = async (passphrase: string): Promise<boolean> => {
    const stored = loadVaultMeta();
    if (!stored?.encrypted) return false;
    try {
      const payload = await decryptJson<VaultPayload>(stored.encrypted, passphrase);
      activePassphraseRef.current = passphrase;
      setFolders(payload.folders ?? []);
      setItems(payload.items ?? []);
      setHasCelebratedFirstSave(Boolean(payload.hasCelebratedFirstSave));
      setIsLocked(false);
      saveVaultMeta({ ...stored, isLocked: false });
      return true;
    } catch {
      return false;
    }
  };

  const handleConfirmRemovePassphrase = async () => {
    const previousPass = activePassphraseRef.current;
    await reencryptAllFiles(previousPass, null);
    activePassphraseRef.current = null;
    setHasPassphrase(false);
    setPendingRemovePassphrase(false);
    await persistVault(folders, items, hasCelebratedFirstSave, null);
    showToast('Passphrase removed');
  };

  const handleExportBackup = () => {
    const exportData = {
      exportedAt: new Date().toISOString(),
      folders,
      items,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stash-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Backup exported');
  };

  const handleConfirmWipeVault = async () => {
    await clearAllFileRecords();
    clearVaultMeta();
    Object.values(previewUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = {};
    setPreviewUrls({});
    activePassphraseRef.current = null;

    const initial = createInitialPayload();
    saveVaultMeta({
      version: 1,
      isLocked: false,
      hasPassphrase: false,
      hasCelebratedFirstSave: false,
      plain: initial,
      updatedAt: Date.now(),
    });
    setFolders(initial.folders);
    setItems([]);
    setHasCelebratedFirstSave(false);
    setHasPassphrase(false);
    setIsLocked(false);
    setSelectedFolderId('all');
    setSearchQuery('');
    setActiveTab('stash');
    setPendingWipeVault(false);
    showToast('Vault erased');
  };

  if (!ready) {
    return (
      <div className="stash-canvas-bg flex min-h-screen items-center justify-center">
        <div className="font-display text-2xl font-bold text-[#1c1824] dark:text-white">
          stash
        </div>
      </div>
    );
  }

  if (isLocked) {
    return (
      <>
        <LockScreen
          theme={theme}
          onToggleTheme={toggleTheme}
          onUnlock={handleUnlock}
          onRequestResetVault={() => setPendingWipeVault(true)}
        />
        <ConfirmDialog
          open={pendingWipeVault}
          title="Erase entire vault?"
          description="You are about to permanently delete all encrypted notes, files, and sticker folders stored on this device."
          consequence="This action cannot be undone. Because your passphrase is unknown, none of the current data can be recovered."
          confirmLabel="Yes, erase everything"
          tone="danger"
          onConfirm={handleConfirmWipeVault}
          onCancel={() => setPendingWipeVault(false)}
        />
      </>
    );
  }

  const activeFolderObj =
    selectedFolderId !== 'all' && selectedFolderId !== 'unfiled'
      ? folderMap.get(selectedFolderId)
      : undefined;

  return (
    <div className="stash-canvas-bg min-h-screen pb-24 md:pb-12">
      {/* Desktop Top Bar — Strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-[#e8e2f3]/80 dark:border-[#292338]/80 bg-white/80 dark:bg-[#14111c]/80 backdrop-blur-md">
        {/* Desktop 3-zone layout */}
        <div className="mx-auto hidden h-16 max-w-6xl items-center justify-between gap-8 px-6 md:flex">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('stash');
              setSelectedFolderId('all');
            }}
            className="font-display text-2xl font-extrabold tracking-tight text-[#1c1824] dark:text-white whitespace-nowrap shrink-0"
          >
            stash
          </a>

          <nav
            aria-label="Desktop navigation"
            className="flex items-center gap-7 text-sm font-semibold text-[#5f576f] dark:text-[#b2a8c4]"
          >
            {(
              [
                ['stash', 'Stash'],
                ['folders', 'Folders'],
                ['search', 'Search'],
                ['settings', 'Settings'],
              ] as [TabKey, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === key
                    ? 'text-[#1c1824] dark:text-white'
                    : 'hover:text-[#1c1824] dark:hover:text-white'
                }`}
              >
                {label}
                {activeTab === key && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#1c1824] dark:bg-[#c4b5fd]" />
                )}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleOpenAddItem}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-2xl bg-[#1c1824] dark:bg-[#c4b5fd] px-5 py-2 text-sm font-semibold text-white dark:text-[#1c1824] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" strokeWidth={2.6} />
              <span>Drop in</span>
            </button>
          </div>
        </div>

        {/* Mobile ultra-compact Top Bar (48px) */}
        <div className="flex h-12 items-center justify-between px-4 md:hidden">
          <button
            type="button"
            onClick={() => {
              setActiveTab('stash');
              setSelectedFolderId('all');
            }}
            className="font-display text-xl font-extrabold tracking-tight text-[#1c1824] dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            stash
          </button>

          <div className="flex items-center gap-1">
            {hasPassphrase && (
              <button
                type="button"
                onClick={handleLockNow}
                aria-label="Lock stash now"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#4a4258] dark:text-[#cfc6de] hover:bg-[#f0ebf8] dark:hover:bg-[#251f33] cursor-pointer"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#4a4258] dark:text-[#cfc6de] hover:bg-[#f0ebf8] dark:hover:bg-[#251f33] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:pt-8">
        {/* Page Heading & quiet workspace controls */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.08] tracking-tight text-[#1c1824] dark:text-white">
              {activeTab === 'stash' &&
                (activeFolderObj
                  ? `${activeFolderObj.emoji} ${activeFolderObj.name}`
                  : selectedFolderId === 'unfiled'
                  ? 'Unfiled notes'
                  : 'Your stash')}
              {activeTab === 'folders' && 'Sticker folders'}
              {activeTab === 'search' && 'Search stash'}
              {activeTab === 'settings' && 'Lock & settings'}
            </h1>
            <p className="mt-1.5 text-[15px] text-[#5f576f] dark:text-[#b2a8c4] tabular-nums">
              {activeTab === 'stash' &&
                `${visibleItems.length} ${visibleItems.length === 1 ? 'drop' : 'drops'} · ${
                  hasPassphrase ? 'Passphrase protected' : 'Saved on this device'
                }`}
              {activeTab === 'folders' &&
                `${folders.length} ${folders.length === 1 ? 'folder' : 'folders'} · tap to peek inside`}
              {activeTab === 'search' && 'Find notes, ideas, or saved filenames fast.'}
              {activeTab === 'settings' && 'Keep your stash cozy and locked tight.'}
            </p>
          </div>

          {/* Desktop quick utility buttons (outside header to respect 3-zone contract) */}
          <div className="hidden items-center gap-2.5 md:flex">
            {hasPassphrase && (
              <button
                type="button"
                onClick={handleLockNow}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-[#dfd8ec] dark:border-[#342c44] bg-white/80 dark:bg-[#1a1624]/80 px-4 py-2 text-sm font-semibold text-[#1c1824] dark:text-white hover:bg-white dark:hover:bg-[#231d31] cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>Lock now</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-[#dfd8ec] dark:border-[#342c44] bg-white/80 dark:bg-[#1a1624]/80 px-4 py-2 text-sm font-semibold text-[#1c1824] dark:text-white hover:bg-white dark:hover:bg-[#231d31] cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* TAB: STASH */}
        {activeTab === 'stash' && (
          <div className="mt-7 space-y-8">
            {/* Sticker folders rail */}
            <section aria-label="Sticker folders">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#1c1824] dark:text-white">
                  Folders
                </h2>
                <button
                  type="button"
                  onClick={handleOpenNewFolder}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-[#4c1d95] dark:text-[#d8cbff] hover:bg-[#ede7fb]/80 dark:hover:bg-[#2b2242] cursor-pointer"
                >
                  <FolderPlus className="h-4 w-4" />
                  <span>New folder</span>
                </button>
              </div>

              <div className="no-scrollbar flex items-stretch gap-3.5 overflow-x-auto pb-2 pt-1">
                {folders.map((folder) => (
                  <StickerFolder
                    key={folder.id}
                    folder={folder}
                    count={folderCounts[folder.id] ?? 0}
                    theme={theme}
                    compact
                    active={selectedFolderId === folder.id}
                    onSelect={(id) =>
                      setSelectedFolderId((prev) => (prev === id ? 'all' : id))
                    }
                    onEdit={(f) => {
                      setEditingFolder(f);
                      setFolderModalOpen(true);
                    }}
                  />
                ))}
              </div>
            </section>

            {/* Interactive filter controls */}
            <section aria-label="Saved items">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                {selectedFolderId !== 'all' || unfiledCount > 0 ? (
                  <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-[#efe9f8]/80 dark:bg-[#211c2d] p-1">
                    <button
                      type="button"
                      onClick={() => setSelectedFolderId('all')}
                      className={`min-h-[36px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        selectedFolderId === 'all'
                          ? 'bg-white dark:bg-[#14101d] text-[#1c1824] dark:text-white shadow-sm'
                          : 'text-[#625972] dark:text-[#aaa0bc] hover:text-[#1c1824] dark:hover:text-white'
                      }`}
                    >
                      Everything ({items.length})
                    </button>
                    {unfiledCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedFolderId('unfiled')}
                        className={`min-h-[36px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          selectedFolderId === 'unfiled'
                            ? 'bg-white dark:bg-[#14101d] text-[#1c1824] dark:text-white shadow-sm'
                            : 'text-[#625972] dark:text-[#aaa0bc] hover:text-[#1c1824] dark:hover:text-white'
                        }`}
                      >
                        Unfiled ({unfiledCount})
                      </button>
                    )}
                  </div>
                ) : (
                  <h2 className="font-display text-lg font-bold text-[#1c1824] dark:text-white">
                    Recent drops
                  </h2>
                )}

                {items.length > 0 && (
                  <div className="flex items-center gap-1 rounded-2xl bg-[#efe9f8]/80 dark:bg-[#211c2d] p-1">
                    {(
                      [
                        ['all', 'All'],
                        ['note', 'Notes'],
                        ['file', 'Files'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setKindFilter(key)}
                        className={`min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          kindFilter === key
                            ? 'bg-white dark:bg-[#14101d] text-[#1c1824] dark:text-white shadow-sm'
                            : 'text-[#625972] dark:text-[#aaa0bc] hover:text-[#1c1824] dark:hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {visibleItems.length === 0 ? (
                <div className="animate-note-pop flex flex-col items-center justify-center rounded-[32px] border border-dashed border-[#d8cde9] dark:border-[#342c44] bg-white/75 dark:bg-[#191522]/65 px-6 py-16 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#ede7fb] dark:bg-[#31264d] text-[#5b459e] dark:text-[#ddd6fe]">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <h2 className="mt-5 font-display text-2xl font-bold text-[#1c1824] dark:text-white">
                    {selectedFolderId === 'all'
                      ? 'Your stash is empty. Drop something in ✨'
                      : 'Nothing tucked in here yet'}
                  </h2>
                  <p className="mt-2 max-w-sm text-[15px] text-[#5e566d] dark:text-[#b4aac5]">
                    {selectedFolderId === 'all'
                      ? 'Save a quick note, a link, or a private file — lock it up whenever you want.'
                      : 'Add a note or file to this folder, or switch back to see everything.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenAddItem}
                    className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#1c1824] dark:bg-[#c4b5fd] px-6 py-3 text-sm font-semibold text-white dark:text-[#1c1824] shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                    <span>Drop something in</span>
                  </button>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleItems.map((item, idx) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      folder={item.folderId ? folderMap.get(item.folderId) : undefined}
                      theme={theme}
                      index={idx}
                      previewUrl={previewUrls[item.id]}
                      onOpen={(selected) => setViewingItemId(selected.id)}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB: FOLDERS */}
        {activeTab === 'folders' && (
          <div className="mt-7">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {folders.map((folder) => (
                <StickerFolder
                  key={folder.id}
                  folder={folder}
                  count={folderCounts[folder.id] ?? 0}
                  theme={theme}
                  onSelect={(id) => {
                    setSelectedFolderId(id);
                    setActiveTab('stash');
                  }}
                  onEdit={(f) => {
                    setEditingFolder(f);
                    setFolderModalOpen(true);
                  }}
                />
              ))}

              {/* Add new sticker folder tile */}
              <button
                type="button"
                onClick={handleOpenNewFolder}
                className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-[24px] border-2 border-dashed border-[#d4cae8] dark:border-[#39304c] bg-white/60 dark:bg-[#191522]/55 p-5 text-[#4e465d] dark:text-[#c7bed7] transition-transform hover:-translate-y-1 hover:border-violet-400 active:scale-[0.98] cursor-pointer"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ede7fb] dark:bg-[#2f2547] text-[#4c1d95] dark:text-[#ddd6fe]">
                  <FolderPlus className="h-5 w-5" />
                </span>
                <span className="font-display text-base font-bold">New folder</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB: SEARCH */}
        {activeTab === 'search' && (
          <div className="mt-7 space-y-6">
            <div className="relative max-w-2xl">
              <label htmlFor="stash-search-input" className="sr-only">
                Search your stash
              </label>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#787088] dark:text-[#9c92ae]" />
              <input
                id="stash-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search titles, notes, or filenames..."
                autoFocus
                className="min-h-[54px] w-full rounded-[24px] border border-[#dfd8ec] dark:border-[#342c44] bg-white/95 dark:bg-[#191522]/95 pl-12 pr-4 text-[16px] text-[#1c1824] dark:text-white placeholder:text-[#8f86a0] shadow-[0_8px_24px_-14px_rgba(28,24,36,0.14)] focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            {visibleItems.length === 0 ? (
              <div className="rounded-[28px] border border-dashed border-[#d8cde9] dark:border-[#342c44] bg-white/70 dark:bg-[#191522]/60 px-6 py-12 text-center">
                <p className="font-display text-xl font-bold text-[#1c1824] dark:text-white">
                  {searchQuery.trim()
                    ? 'No matches found'
                    : 'Your stash is empty. Drop something in ✨'}
                </p>
                <p className="mt-1.5 text-sm text-[#625a72] dark:text-[#a89fba]">
                  {searchQuery.trim()
                    ? 'Try a shorter word or check another folder.'
                    : 'Save something first and it will show up here instantly.'}
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleItems.map((item, idx) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    folder={item.folderId ? folderMap.get(item.folderId) : undefined}
                    theme={theme}
                    index={idx}
                    previewUrl={previewUrls[item.id]}
                    onOpen={(selected) => setViewingItemId(selected.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: SETTINGS */}
        {activeTab === 'settings' && (
          <div className="mt-7">
            <SettingsView
              theme={theme}
              hasPassphrase={hasPassphrase}
              itemCount={items.length}
              folderCount={folders.length}
              onToggleTheme={toggleTheme}
              onSetPassphrase={handleSetPassphrase}
              onLockNow={handleLockNow}
              onRemovePassphrase={() => setPendingRemovePassphrase(true)}
              onExportBackup={handleExportBackup}
              onRequestWipeAll={() => setPendingWipeVault(true)}
            />
          </div>
        )}
      </main>

      {/* Mobile Bottom Nav with one big "+" button */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onAdd={handleOpenAddItem}
      />

      {/* Modals */}
      <FolderModal
        open={folderModalOpen}
        editingFolder={editingFolder}
        existingFolders={folders}
        theme={theme}
        onSave={handleSaveFolder}
        onRequestDelete={(folder) => {
          setDeleteFolderAlsoItems(false);
          setPendingDeleteFolder(folder);
        }}
        onClose={() => {
          setFolderModalOpen(false);
          setEditingFolder(null);
        }}
      />

      <ItemModal
        open={itemModalOpen}
        editingItem={editingItem}
        folders={folders}
        defaultFolderId={
          selectedFolderId !== 'all' && selectedFolderId !== 'unfiled'
            ? selectedFolderId
            : null
        }
        onSave={handleSaveItem}
        onClose={() => {
          setItemModalOpen(false);
          setEditingItem(null);
        }}
      />

      <ItemViewerModal
        item={viewingItem}
        folder={
          viewingItem?.folderId ? folderMap.get(viewingItem.folderId) : undefined
        }
        fileUrl={viewingItem ? previewUrls[viewingItem.id] : undefined}
        onEdit={(item) => {
          setViewingItemId(null);
          setEditingItem(item);
          setItemModalOpen(true);
        }}
        onTogglePin={handleTogglePin}
        onDownload={handleDownloadFile}
        onRequestDelete={(item) => setPendingDeleteItem(item)}
        onClose={() => setViewingItemId(null)}
      />

      {/* Serious Delete Item Warning */}
      <ConfirmDialog
        open={Boolean(pendingDeleteItem)}
        title={`Delete ${pendingDeleteItem?.kind === 'file' ? 'file' : 'note'} permanently?`}
        description={`You are about to delete "${
          pendingDeleteItem?.title || pendingDeleteItem?.file?.name || 'Untitled note'
        }".`}
        consequence="This cannot be undone. Once deleted, this item and any attached file are permanently removed from this device."
        confirmLabel="Delete permanently"
        tone="danger"
        onConfirm={handleConfirmDeleteItem}
        onCancel={() => setPendingDeleteItem(null)}
      />

      {/* Serious Delete Folder Warning */}
      <ConfirmDialog
        open={Boolean(pendingDeleteFolder)}
        title={`Delete "${pendingDeleteFolder?.name ?? ''}" folder?`}
        description={
          pendingDeleteFolder && (folderCounts[pendingDeleteFolder.id] ?? 0) > 0
            ? `This folder currently holds ${folderCounts[pendingDeleteFolder.id]} ${
                folderCounts[pendingDeleteFolder.id] === 1 ? 'item' : 'items'
              }. Choose whether to keep them unfiled or delete them forever.`
            : 'This sticker folder is empty and will be removed.'
        }
        consequence={
          deleteFolderAlsoItems
            ? 'Every note and file inside this folder will be permanently deleted and cannot be recovered.'
            : 'Removing this folder cannot be undone. Items kept unfiled will remain in Everything.'
        }
        confirmLabel={
          deleteFolderAlsoItems ? 'Delete folder & items' : 'Delete folder'
        }
        tone={deleteFolderAlsoItems ? 'danger' : 'warning'}
        extraContent={
          pendingDeleteFolder && (folderCounts[pendingDeleteFolder.id] ?? 0) > 0 ? (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#e6def4] dark:border-[#342c44] p-3 text-sm text-[#2c2538] dark:text-[#e3dcee]">
              <input
                type="checkbox"
                checked={deleteFolderAlsoItems}
                onChange={(e) => setDeleteFolderAlsoItems(e.target.checked)}
                className="mt-1 h-4 w-4 accent-red-600"
              />
              <span>Also permanently delete all items inside this folder</span>
            </label>
          ) : undefined
        }
        onConfirm={handleConfirmDeleteFolder}
        onCancel={() => {
          setPendingDeleteFolder(null);
          setDeleteFolderAlsoItems(false);
        }}
      />

      {/* Serious Remove Passphrase Warning */}
      <ConfirmDialog
        open={pendingRemovePassphrase}
        title="Remove passphrase lock?"
        description="Your notes and files will be decrypted and stored without a passphrase in this browser."
        consequence="Anyone with access to this device or browser profile will be able to read your stash."
        confirmLabel="Remove passphrase"
        tone="warning"
        onConfirm={handleConfirmRemovePassphrase}
        onCancel={() => setPendingRemovePassphrase(false)}
      />

      {/* Serious Erase Everything Warning */}
      <ConfirmDialog
        open={pendingWipeVault}
        title="Erase entire stash?"
        description="All notes, saved files, and custom sticker folders stored in this browser will be permanently wiped."
        consequence="This action cannot be undone. Export a backup first if you want to keep your notes."
        confirmLabel="Yes, erase everything"
        tone="danger"
        onConfirm={handleConfirmWipeVault}
        onCancel={() => setPendingWipeVault(false)}
      />

      {/* Confetti on first save */}
      <ConfettiBurst
        active={showConfetti}
        onComplete={() => setShowConfetti(false)}
      />

      {/* Subtle toast feedback */}
      {toastMessage && !showConfetti && (
        <div
          role="status"
          aria-live="polite"
          className="animate-note-pop fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#1c1824] dark:bg-white px-5 py-2.5 text-sm font-semibold text-white dark:text-[#1c1824] shadow-xl md:bottom-8"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
