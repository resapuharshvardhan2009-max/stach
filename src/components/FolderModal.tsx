import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { Folder, FolderColorKey, ThemeMode } from '../types/stash';
import { FOLDER_COLORS, FOLDER_COLOR_LIST, STICKER_EMOJIS } from '../utils/constants';
import { validateFolderName } from '../utils/stashLogic';

interface FolderModalProps {
  open: boolean;
  editingFolder: Folder | null;
  existingFolders: Folder[];
  theme: ThemeMode;
  onSave: (data: { id?: string; name: string; emoji: string; color: FolderColorKey }) => void;
  onRequestDelete?: (folder: Folder) => void;
  onClose: () => void;
}

export function FolderModal({
  open,
  editingFolder,
  existingFolders,
  theme,
  onSave,
  onRequestDelete,
  onClose,
}: FolderModalProps) {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('💡');
  const [color, setColor] = useState<FolderColorKey>('lavender');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingFolder) {
      setName(editingFolder.name);
      setEmoji(editingFolder.emoji);
      setColor(editingFolder.color);
    } else {
      setName('');
      const unusedColor = FOLDER_COLOR_LIST.find(
        (c) => !existingFolders.some((f) => f.color === c.key)
      );
      setColor(unusedColor?.key ?? 'peach');
      setEmoji(STICKER_EMOJIS[existingFolders.length % STICKER_EMOJIS.length] ?? '🌟');
    }
    setError(null);
  }, [open, editingFolder, existingFolders]);

  if (!open) return null;

  const isDark = theme === 'dark';
  const previewStyle = FOLDER_COLORS[color];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateFolderName(name, existingFolders, editingFolder?.id);
    if (validationError) {
      setError(validationError);
      return;
    }
    onSave({
      id: editingFolder?.id,
      name: name.trim(),
      emoji,
      color,
    });
  };

  return (
    <div
      className="animate-modal-fade fixed inset-0 z-50 flex items-end justify-center bg-[#120f19]/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="folder-modal-title"
    >
      <div className="animate-sheet-up max-h-[92vh] w-full overflow-y-auto rounded-t-[32px] border border-[#e6def4] dark:border-[#2f283f] bg-white dark:bg-[#191522] p-6 shadow-2xl sm:max-w-md sm:rounded-[32px]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#ded6ec] dark:bg-[#352d46] sm:hidden" />

        <div className="flex items-center justify-between">
          <h2
            id="folder-modal-title"
            className="font-display text-2xl font-bold text-[#1c1824] dark:text-white"
          >
            {editingFolder ? 'Edit folder' : 'New sticker folder'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close folder dialog"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5c546b] dark:text-[#b5abc7] hover:bg-[#f2edf9] dark:hover:bg-[#272136] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live sticker folder preview */}
        <div className="mt-5 flex justify-center">
          <div className="w-[180px]">
            <div
              className="ml-3 h-3.5 w-[44%] rounded-t-xl border-x-2 border-t-2 border-white dark:border-[#2a2438]"
              style={{ backgroundColor: isDark ? previewStyle.tabBgDark : previewStyle.tabBg }}
            />
            <div
              className="relative -mt-1 flex min-h-[118px] flex-col justify-between rounded-[22px] rounded-tl-[8px] border-[3px] border-white dark:border-[#2a2438] p-4 shadow-[0_12px_28px_-12px_rgba(28,24,36,0.28)]"
              style={{
                backgroundImage: isDark ? previewStyle.bodyBgDark : previewStyle.bodyBg,
              }}
            >
              <span
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 dark:bg-[#f6f3fb]/90 text-2xl shadow-sm"
                aria-hidden="true"
              >
                {emoji}
              </span>
              <div
                className="mt-2 font-display text-lg font-bold truncate"
                style={{
                  color: isDark ? previewStyle.accentTextDark : previewStyle.accentText,
                }}
              >
                {name.trim() || 'Folder name'}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="folder-name-input"
              className="block text-sm font-semibold text-[#1c1824] dark:text-white"
            >
              Name
            </label>
            <input
              id="folder-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Playlists, Outfits, Notes"
              maxLength={24}
              className="mt-2 w-full rounded-2xl border border-[#e0d8ef] dark:border-[#342c44] bg-[#faf8fe] dark:bg-[#13101a] px-4 py-3 text-[15px] text-[#1c1824] dark:text-white placeholder:text-[#8f86a0] focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
            {error && (
              <p className="mt-1.5 text-sm font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
          </div>

          <div>
            <span className="block text-sm font-semibold text-[#1c1824] dark:text-white">
              Pick a color
            </span>
            <div className="mt-2.5 grid grid-cols-6 gap-2.5">
              {FOLDER_COLOR_LIST.map((option) => {
                const selected = option.key === color;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setColor(option.key)}
                    aria-label={option.label}
                    aria-pressed={selected}
                    className={`flex h-11 w-full items-center justify-center rounded-2xl border-2 transition-transform hover:scale-105 cursor-pointer ${
                      selected
                        ? 'border-[#1c1824] dark:border-white scale-105 shadow-sm'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: option.swatch }}
                  >
                    {selected && (
                      <span className="h-2.5 w-2.5 rounded-full bg-[#1c1824]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-[#1c1824] dark:text-white">
              Pick a sticker
            </span>
            <div className="mt-2.5 grid grid-cols-6 gap-2">
              {STICKER_EMOJIS.map((itemEmoji) => {
                const selected = itemEmoji === emoji;
                return (
                  <button
                    key={itemEmoji}
                    type="button"
                    onClick={() => setEmoji(itemEmoji)}
                    aria-label={`Emoji ${itemEmoji}`}
                    aria-pressed={selected}
                    className={`flex h-11 w-full items-center justify-center rounded-2xl text-xl transition-transform hover:scale-105 cursor-pointer ${
                      selected
                        ? 'bg-[#ede7fb] dark:bg-[#352a52] ring-2 ring-[#1c1824] dark:ring-[#c4b5fd]'
                        : 'bg-[#f6f3fb] dark:bg-[#231d31] hover:bg-[#ede7f7] dark:hover:bg-[#2d2540]'
                    }`}
                  >
                    {itemEmoji}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {editingFolder && onRequestDelete ? (
              <button
                type="button"
                onClick={() => onRequestDelete(editingFolder)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-2xl px-4 py-2.5 text-sm font-semibold text-[#5a5269] dark:text-[#b9b0ca] hover:bg-[#f4f0fa] dark:hover:bg-[#262033] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-2xl bg-[#1c1824] dark:bg-[#c4b5fd] px-6 py-2.5 text-sm font-semibold text-white dark:text-[#1c1824] transition-transform active:scale-[0.98] cursor-pointer"
              >
                {editingFolder ? 'Save folder' : 'Create folder'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
