import { FileText, Image as ImageIcon, Paperclip, Pin } from 'lucide-react';
import type { Folder, StashItem, ThemeMode } from '../types/stash';
import { FOLDER_COLORS } from '../utils/constants';
import { formatFileSize, formatShortDate, isImageMime } from '../utils/stashLogic';

interface ItemCardProps {
  item: StashItem;
  folder?: Folder;
  theme: ThemeMode;
  index?: number;
  previewUrl?: string;
  onOpen: (item: StashItem) => void;
}

export function ItemCard({
  item,
  folder,
  theme,
  index = 0,
  previewUrl,
  onOpen,
}: ItemCardProps) {
  const isDark = theme === 'dark';
  const colorStyle = folder ? FOLDER_COLORS[folder.color] : null;
  const hasImagePreview = Boolean(previewUrl && isImageMime(item.file?.type));

  const cardBg = colorStyle
    ? isDark
      ? colorStyle.tintCardDark
      : colorStyle.tintCard
    : isDark
    ? '#1c1826'
    : '#ffffff';

  const borderColor = colorStyle
    ? isDark
      ? colorStyle.borderDark
      : colorStyle.border
    : isDark
    ? '#2e283e'
    : '#ebe6f5';

  const delayMs = Math.min(index * 45, 240);

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      aria-label={`Open ${item.title || item.file?.name || 'stash item'}`}
      className="animate-note-pop group flex w-full flex-col justify-between rounded-[28px] border p-5 text-left shadow-[0_6px_24px_-12px_rgba(28,24,36,0.12)] transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
      style={{
        backgroundColor: cardBg,
        borderColor,
        animationDelay: `${delayMs}ms`,
      }}
    >
      <div className="w-full">
        {hasImagePreview && (
          <div className="mb-4 overflow-hidden rounded-2xl bg-black/5 dark:bg-white/5 aspect-[16/10]">
            <img
              src={previewUrl}
              alt={item.title || item.file?.name || 'Saved image'}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[19px] font-bold leading-snug text-[#1c1824] dark:text-[#f5f2fa] line-clamp-2">
            {item.title || item.file?.name || 'Untitled note'}
          </h3>
          {item.pinned && (
            <Pin
              className="mt-1 h-4 w-4 shrink-0 text-[#5b459e] dark:text-[#c4b5fd]"
              aria-label="Pinned"
            />
          )}
        </div>

        {item.content && (
          <p className="mt-2 text-[15px] leading-relaxed text-[#4f485c] dark:text-[#c3bad1] line-clamp-3 whitespace-pre-line">
            {item.content}
          </p>
        )}

        {item.kind === 'file' && item.file && !hasImagePreview && (
          <div className="mt-3.5 flex items-center gap-2.5 text-sm font-medium text-[#3b3448] dark:text-[#d8d0e5]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 dark:bg-white/10">
              {isImageMime(item.file.type) ? (
                <ImageIcon className="h-4 w-4" />
              ) : item.file.type.includes('text') ? (
                <FileText className="h-4 w-4" />
              ) : (
                <Paperclip className="h-4 w-4" />
              )}
            </span>
            <span className="truncate">{item.file.name}</span>
          </div>
        )}
      </div>

      {/* Unboxed quiet metadata row separated with middots */}
      <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#645c73] dark:text-[#a69cb8]">
        {folder ? (
          <span>
            {folder.emoji} {folder.name}
          </span>
        ) : (
          <span>Unfiled</span>
        )}
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{formatShortDate(item.updatedAt)}</span>
        {item.kind === 'file' && item.file && (
          <>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatFileSize(item.file.size)}</span>
          </>
        )}
      </div>
    </button>
  );
}
