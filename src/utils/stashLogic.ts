import type { Folder, StashItem } from '../types/stash';

export function filterAndSortItems(
  items: StashItem[],
  options: {
    folderId?: string | 'all' | 'unfiled';
    query?: string;
    kind?: 'all' | 'note' | 'file';
  } = {}
): StashItem[] {
  const { folderId = 'all', query = '', kind = 'all' } = options;
  const normalizedQuery = query.trim().toLowerCase();

  return items
    .filter((item) => {
      if (folderId === 'unfiled' && item.folderId !== null) return false;
      if (folderId !== 'all' && folderId !== 'unfiled' && item.folderId !== folderId) {
        return false;
      }
      if (kind !== 'all' && item.kind !== kind) return false;
      if (!normalizedQuery) return true;
      const haystack = [
        item.title,
        item.content,
        item.file?.name ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    })
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return b.updatedAt - a.updatedAt;
    });
}

export function getFolderCounts(items: StashItem[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    if (item.folderId) {
      counts[item.folderId] = (counts[item.folderId] ?? 0) + 1;
    }
  }
  return counts;
}

export function removeFolderFromItems(
  items: StashItem[],
  folderId: string,
  deleteItemsInside: boolean
): StashItem[] {
  if (deleteItemsInside) {
    return items.filter((item) => item.folderId !== folderId);
  }
  return items.map((item) =>
    item.folderId === folderId ? { ...item, folderId: null } : item
  );
}

export function validateFolderName(
  name: string,
  existingFolders: Folder[],
  excludeId?: string
): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Give your folder a name.';
  }
  if (trimmed.length > 24) {
    return 'Keep folder names under 24 characters.';
  }
  const duplicate = existingFolders.some(
    (folder) =>
      folder.id !== excludeId &&
      folder.name.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) {
    return 'You already have a folder with that name.';
  }
  return null;
}

export function validatePassphrasePair(
  passphrase: string,
  confirm: string
): string | null {
  if (passphrase.length < 6) {
    return 'Use at least 6 characters for your passphrase.';
  }
  if (passphrase !== confirm) {
    return 'Those passphrases do not match.';
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function formatShortDate(timestamp: number, now: number = Date.now()): string {
  const diffMs = Math.max(0, now - timestamp);
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function createId(prefix: string): string {
  const rand =
    typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function shouldTriggerFirstSaveConfetti(
  hasCelebratedBefore: boolean,
  previousItemCount: number,
  nextItemCount: number
): boolean {
  return !hasCelebratedBefore && previousItemCount === 0 && nextItemCount > 0;
}

export function isImageMime(mime?: string): boolean {
  return Boolean(mime && mime.startsWith('image/'));
}
