import { useState } from 'react';
import { Pencil } from 'lucide-react';
import type { Folder, ThemeMode } from '../types/stash';
import { FOLDER_COLORS } from '../utils/constants';

interface StickerFolderProps {
  folder: Folder;
  count: number;
  theme: ThemeMode;
  active?: boolean;
  compact?: boolean;
  onSelect: (folderId: string) => void;
  onEdit?: (folder: Folder) => void;
}

export function StickerFolder({
  folder,
  count,
  theme,
  active = false,
  compact = false,
  onSelect,
  onEdit,
}: StickerFolderProps) {
  const [bouncing, setBouncing] = useState(false);
  const style = FOLDER_COLORS[folder.color];
  const isDark = theme === 'dark';

  const triggerBounce = () => {
    setBouncing(false);
    // Force reflow via next frame so rapid taps replay bounce cleanly
    requestAnimationFrame(() => setBouncing(true));
  };

  const handleClick = () => {
    triggerBounce();
    onSelect(folder.id);
  };

  return (
    <div
      className={`group relative shrink-0 ${compact ? 'w-[144px]' : 'w-full'} ${
        bouncing ? 'animate-folder-bounce' : ''
      }`}
      onAnimationEnd={() => setBouncing(false)}
    >
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={active}
        aria-label={`${folder.name} folder, ${count} ${count === 1 ? 'item' : 'items'}`}
        className={`relative block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#110f17] rounded-[24px] transition-transform duration-200 hover:-translate-y-1 active:scale-[0.97] cursor-pointer ${
          active ? '-translate-y-0.5' : ''
        }`}
      >
        {/* Top sticker folder tab */}
        <div
          className="h-3.5 w-[44%] ml-3 rounded-t-xl border-t-2 border-x-2 border-white dark:border-[#241f31]"
          style={{
            backgroundColor: isDark ? style.tabBgDark : style.tabBg,
          }}
        />

        {/* Main sticker folder body */}
        <div
          className={`relative -mt-1 flex flex-col justify-between rounded-[22px] rounded-tl-[8px] border-[3px] border-white dark:border-[#241f31] transition-shadow duration-200 ${
            compact ? 'min-h-[108px] p-3.5' : 'min-h-[138px] p-5'
          } ${
            active
              ? 'shadow-[0_12px_28px_-10px_rgba(68,46,122,0.35)] ring-2 ring-[#1c1824] dark:ring-white/80'
              : 'shadow-[0_8px_20px_-10px_rgba(28,24,36,0.18)] group-hover:shadow-[0_14px_26px_-10px_rgba(28,24,36,0.24)]'
          }`}
          style={{
            backgroundImage: isDark ? style.bodyBgDark : style.bodyBg,
          }}
        >
          {/* Subtle sticker highlight lip */}
          <div className="flex items-start justify-between gap-2">
            <span
              className={`inline-flex items-center justify-center rounded-2xl bg-white/90 dark:bg-[#f6f3fb]/90 shadow-sm ${
                compact ? 'h-10 w-10 text-xl' : 'h-12 w-12 text-2xl'
              }`}
              aria-hidden="true"
            >
              {folder.emoji}
            </span>
          </div>

          <div className={compact ? 'mt-2.5' : 'mt-4'}>
            <div
              className={`font-display font-bold leading-tight truncate ${
                compact ? 'text-[15px]' : 'text-lg'
              }`}
              style={{ color: isDark ? style.accentTextDark : style.accentText }}
            >
              {folder.name}
            </div>
            <div
              className="mt-0.5 text-xs font-medium tabular-nums opacity-80"
              style={{ color: isDark ? style.accentTextDark : style.accentText }}
            >
              {count} {count === 1 ? 'item' : 'items'}
            </div>
          </div>
        </div>
      </button>

      {onEdit && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(folder);
          }}
          aria-label={`Edit ${folder.name} folder`}
          className="absolute right-2.5 top-5 flex h-8 w-8 items-center justify-center rounded-xl border border-white/60 dark:border-white/10 bg-white/75 dark:bg-[#1e1a29]/75 text-[#1c1824] dark:text-white backdrop-blur-sm shadow-sm opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:scale-105 cursor-pointer"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
