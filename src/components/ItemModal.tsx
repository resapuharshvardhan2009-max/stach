import { useEffect, useRef, useState } from 'react';
import { FileUp, Pin, X } from 'lucide-react';
import type { Folder, ItemKind, StashFileMeta, StashItem } from '../types/stash';
import { MAX_FILE_SIZE_BYTES } from '../utils/constants';
import { formatFileSize } from '../utils/stashLogic';

interface ItemModalProps {
  open: boolean;
  editingItem: StashItem | null;
  folders: Folder[];
  defaultFolderId: string | null;
  onSave: (payload: {
    id?: string;
    kind: ItemKind;
    title: string;
    content: string;
    folderId: string | null;
    pinned: boolean;
    file?: StashFileMeta;
    fileBuffer?: ArrayBuffer;
    removeExistingFile?: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

export function ItemModal({
  open,
  editingItem,
  folders,
  defaultFolderId,
  onSave,
  onClose,
}: ItemModalProps) {
  const [kind, setKind] = useState<ItemKind>('note');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [folderId, setFolderId] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{
    meta: StashFileMeta;
    buffer: ArrayBuffer;
  } | null>(null);
  const [keepExistingFile, setKeepExistingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setKind(editingItem.kind);
      setTitle(editingItem.title);
      setContent(editingItem.content);
      setFolderId(editingItem.folderId);
      setPinned(Boolean(editingItem.pinned));
      setKeepExistingFile(Boolean(editingItem.file));
    } else {
      setKind('note');
      setTitle('');
      setContent('');
      setFolderId(defaultFolderId);
      setPinned(false);
      setKeepExistingFile(false);
    }
    setSelectedFile(null);
    setError(null);
    setSaving(false);
  }, [open, editingItem, defaultFolderId]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(`Keep files under ${formatFileSize(MAX_FILE_SIZE_BYTES)} for fast local encryption.`);
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      setSelectedFile({
        meta: {
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
        },
        buffer,
      });
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ''));
      }
      setKind('file');
      setKeepExistingFile(false);
      setError(null);
    } catch {
      setError('Could not read that file. Please try another one.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasFile = Boolean(selectedFile || (keepExistingFile && editingItem?.file));
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle && !trimmedContent && !hasFile) {
      setError('Write a note or drop in a file first.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        id: editingItem?.id,
        kind: hasFile ? 'file' : 'note',
        title: trimmedTitle,
        content: trimmedContent,
        folderId,
        pinned,
        file: selectedFile?.meta ?? (keepExistingFile ? editingItem?.file : undefined),
        fileBuffer: selectedFile?.buffer,
        removeExistingFile: Boolean(editingItem?.file && !keepExistingFile && !selectedFile),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save right now.');
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-modal-fade fixed inset-0 z-50 flex items-end justify-center bg-[#120f19]/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-modal-title"
    >
      <div className="animate-sheet-up max-h-[92vh] w-full overflow-y-auto rounded-t-[32px] border border-[#e6def4] dark:border-[#2f283f] bg-white dark:bg-[#191522] p-6 shadow-2xl sm:max-w-lg sm:rounded-[32px]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#ded6ec] dark:bg-[#352d46] sm:hidden" />

        <div className="flex items-center justify-between">
          <h2
            id="item-modal-title"
            className="font-display text-2xl font-bold text-[#1c1824] dark:text-white"
          >
            {editingItem ? 'Edit stash' : 'Drop something in'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5c546b] dark:text-[#b5abc7] hover:bg-[#f2edf9] dark:hover:bg-[#272136] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented toggle between Note & File */}
        <div className="mt-4 flex items-center gap-1 rounded-2xl bg-[#f3eef9] dark:bg-[#241e32] p-1">
          <button
            type="button"
            onClick={() => setKind('note')}
            className={`flex-1 min-h-[40px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              kind === 'note'
                ? 'bg-white dark:bg-[#15111d] text-[#1c1824] dark:text-white shadow-sm'
                : 'text-[#625972] dark:text-[#a89fba] hover:text-[#1c1824] dark:hover:text-white'
            }`}
          >
            Note
          </button>
          <button
            type="button"
            onClick={() => setKind('file')}
            className={`flex-1 min-h-[40px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              kind === 'file'
                ? 'bg-white dark:bg-[#15111d] text-[#1c1824] dark:text-white shadow-sm'
                : 'text-[#625972] dark:text-[#a89fba] hover:text-[#1c1824] dark:hover:text-white'
            }`}
          >
            File
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {kind === 'file' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Choose a file to save"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#cfc5e4] dark:border-[#3e3554] bg-[#faf8fe] dark:bg-[#14111c] px-4 py-6 text-center transition-colors hover:border-violet-400 cursor-pointer"
              >
                <FileUp className="h-6 w-6 text-[#5b459e] dark:text-[#c4b5fd]" />
                <span className="mt-2 text-sm font-semibold text-[#1c1824] dark:text-white">
                  {selectedFile
                    ? selectedFile.meta.name
                    : keepExistingFile && editingItem?.file
                    ? `Current: ${editingItem.file.name}`
                    : 'Tap to pick a file or photo'}
                </span>
                <span className="mt-1 text-xs text-[#6e667e] dark:text-[#9c93ad] tabular-nums">
                  {selectedFile
                    ? formatFileSize(selectedFile.meta.size)
                    : keepExistingFile && editingItem?.file
                    ? `${formatFileSize(editingItem.file.size)} · tap to replace`
                    : `Stored privately on this device · max ${formatFileSize(MAX_FILE_SIZE_BYTES)}`}
                </span>
              </button>

              {(selectedFile || (keepExistingFile && editingItem?.file)) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setKeepExistingFile(false);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="mt-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  Remove attached file
                </button>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="item-title-input"
              className="block text-sm font-semibold text-[#1c1824] dark:text-white"
            >
              Title
            </label>
            <input
              id="item-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder={kind === 'file' ? 'Name this file' : 'Quick headline'}
              className="mt-1.5 w-full rounded-2xl border border-[#e0d8ef] dark:border-[#342c44] bg-[#faf8fe] dark:bg-[#13101a] px-4 py-3 text-[15px] text-[#1c1824] dark:text-white placeholder:text-[#8f86a0] focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="item-content-input"
              className="block text-sm font-semibold text-[#1c1824] dark:text-white"
            >
              {kind === 'file' ? 'Caption or note (optional)' : 'Note'}
            </label>
            <textarea
              id="item-content-input"
              rows={kind === 'file' ? 3 : 5}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setError(null);
              }}
              placeholder={
                kind === 'file'
                  ? 'Add context so future you remembers...'
                  : 'Write literally anything...'
              }
              className="mt-1.5 w-full resize-none rounded-2xl border border-[#e0d8ef] dark:border-[#342c44] bg-[#faf8fe] dark:bg-[#13101a] px-4 py-3 text-[15px] leading-relaxed text-[#1c1824] dark:text-white placeholder:text-[#8f86a0] focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="item-folder-select"
                className="block text-sm font-semibold text-[#1c1824] dark:text-white"
              >
                Sticker folder
              </label>
              <select
                id="item-folder-select"
                value={folderId ?? ''}
                onChange={(e) => setFolderId(e.target.value || null)}
                className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#e0d8ef] dark:border-[#342c44] bg-[#faf8fe] dark:bg-[#13101a] px-4 py-2.5 text-[15px] text-[#1c1824] dark:text-white focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              >
                <option value="">No folder (Unfiled)</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.emoji} {f.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setPinned((p) => !p)}
              aria-pressed={pinned}
              className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                pinned
                  ? 'border-[#1c1824] bg-[#ede7fb] text-[#1c1824] dark:border-[#c4b5fd] dark:bg-[#352a52] dark:text-white'
                  : 'border-[#e0d8ef] dark:border-[#342c44] text-[#5e566d] dark:text-[#b4aac5] hover:bg-[#f6f2fc] dark:hover:bg-[#241e32]'
              }`}
            >
              <Pin className="h-4 w-4" />
              <span>{pinned ? 'Pinned' : 'Pin'}</span>
            </button>
          </div>

          {error && (
            <p className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-2xl px-4 py-2.5 text-sm font-semibold text-[#5a5269] dark:text-[#b9b0ca] hover:bg-[#f4f0fa] dark:hover:bg-[#262033] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-2xl bg-[#1c1824] dark:bg-[#c4b5fd] px-6 py-2.5 text-sm font-semibold text-white dark:text-[#1c1824] transition-transform active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingItem ? 'Save changes' : 'Save to stash'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
