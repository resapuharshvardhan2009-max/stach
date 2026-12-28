import { useState } from 'react';
import { Check, Copy, Download, Pencil, Pin, Trash2, X } from 'lucide-react';
import type { Folder, StashItem } from '../types/stash';
import { formatFileSize, formatShortDate, isImageMime } from '../utils/stashLogic';

interface ItemViewerModalProps {
  item: StashItem | null;
  folder?: Folder;
  fileUrl?: string;
  onEdit: (item: StashItem) => void;
  onTogglePin: (item: StashItem) => void;
  onDownload: (item: StashItem) => void;
  onRequestDelete: (item: StashItem) => void;
  onClose: () => void;
}

export function ItemViewerModal({
  item,
  folder,
  fileUrl,
  onEdit,
  onTogglePin,
  onDownload,
  onRequestDelete,
  onClose,
}: ItemViewerModalProps) {
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const handleCopy = async () => {
    const text = [item.title, item.content].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <div
      className="animate-modal-fade fixed inset-0 z-50 flex items-end justify-center bg-[#120f19]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewer-modal-title"
    >
      <div className="animate-sheet-up max-h-[92vh] w-full overflow-y-auto rounded-t-[32px] border border-[#e6def4] dark:border-[#2f283f] bg-white dark:bg-[#191522] p-6 shadow-2xl sm:max-w-xl sm:rounded-[32px]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#ded6ec] dark:bg-[#352d46] sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-xs font-medium text-[#6a6279] dark:text-[#a89fba]">
              <span>{folder ? `${folder.emoji} ${folder.name}` : 'Unfiled'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatShortDate(item.updatedAt)}</span>
              {item.file && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatFileSize(item.file.size)}</span>
                </>
              )}
            </div>
            <h2
              id="viewer-modal-title"
              className="mt-1.5 font-display text-2xl font-bold leading-tight text-[#1c1824] dark:text-white break-words"
            >
              {item.title || item.file?.name || 'Untitled note'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close item"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5c546b] dark:text-[#b5abc7] hover:bg-[#f2edf9] dark:hover:bg-[#272136] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {fileUrl && item.file && isImageMime(item.file.type) && (
          <div className="mt-5 overflow-hidden rounded-3xl bg-[#f5f1fb] dark:bg-[#13101a]">
            <img
              src={fileUrl}
              alt={item.title || item.file.name}
              className="max-h-[340px] w-full object-contain"
            />
          </div>
        )}

        {item.file && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[#e6def4] dark:border-[#322b42] bg-[#faf8fe] dark:bg-[#14111c] p-4">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[#1c1824] dark:text-white">
                {item.file.name}
              </div>
              <div className="mt-0.5 text-xs text-[#6e667e] dark:text-[#9f95b2] tabular-nums">
                {formatFileSize(item.file.size)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDownload(item)}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl bg-[#1c1824] dark:bg-[#c4b5fd] px-4 py-2 text-xs font-semibold text-white dark:text-[#1c1824] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>
          </div>
        )}

        {item.content && (
          <div className="mt-5 whitespace-pre-wrap text-[16px] leading-relaxed text-[#352f42] dark:text-[#dcd5e8]">
            {item.content}
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-[#eee8f6] dark:border-[#2a2438] pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onTogglePin(item)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm font-semibold text-[#494257] dark:text-[#ccc4da] hover:bg-[#f4f0fa] dark:hover:bg-[#262033] cursor-pointer"
            >
              <Pin className="h-4 w-4" />
              <span>{item.pinned ? 'Unpin' : 'Pin'}</span>
            </button>

            {(item.title || item.content) && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm font-semibold text-[#494257] dark:text-[#ccc4da] hover:bg-[#f4f0fa] dark:hover:bg-[#262033] cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRequestDelete(item)}
              aria-label={`Delete ${item.title || item.file?.name || 'item'}`}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-[#1c1824] dark:bg-[#c4b5fd] px-4 py-2 text-sm font-semibold text-white dark:text-[#1c1824] cursor-pointer"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
