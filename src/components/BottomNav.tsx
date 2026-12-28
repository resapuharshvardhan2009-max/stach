import { FolderHeart, Home, Plus, Search, Shield } from 'lucide-react';
import type { TabKey } from '../types/stash';

interface BottomNavProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onAdd: () => void;
}

export function BottomNav({ activeTab, onSelectTab, onAdd }: BottomNavProps) {
  const navBtnClass = (tab: TabKey) =>
    `flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
      activeTab === tab
        ? 'text-[#1c1824] dark:text-white'
        : 'text-[#736b82] dark:text-[#9c92ae] hover:text-[#1c1824] dark:hover:text-white'
    }`;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#e8e2f3] dark:border-[#2a2438] bg-white/92 dark:bg-[#171420]/92 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-2">
        <button
          type="button"
          onClick={() => onSelectTab('stash')}
          className={navBtnClass('stash')}
          aria-current={activeTab === 'stash' ? 'page' : undefined}
        >
          <Home className="h-5 w-5" strokeWidth={activeTab === 'stash' ? 2.4 : 1.9} />
          <span>Stash</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('folders')}
          className={navBtnClass('folders')}
          aria-current={activeTab === 'folders' ? 'page' : undefined}
        >
          <FolderHeart
            className="h-5 w-5"
            strokeWidth={activeTab === 'folders' ? 2.4 : 1.9}
          />
          <span>Folders</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onAdd}
            aria-label="Add note or file"
            className="-mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1c1824] dark:bg-[#c4b5fd] text-white dark:text-[#1c1824] shadow-[0_10px_24px_-6px_rgba(28,24,36,0.45)] ring-4 ring-[#faf9fd] dark:ring-[#110f17] transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Plus className="h-7 w-7" strokeWidth={2.6} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('search')}
          className={navBtnClass('search')}
          aria-current={activeTab === 'search' ? 'page' : undefined}
        >
          <Search className="h-5 w-5" strokeWidth={activeTab === 'search' ? 2.4 : 1.9} />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('settings')}
          className={navBtnClass('settings')}
          aria-current={activeTab === 'settings' ? 'page' : undefined}
        >
          <Shield
            className="h-5 w-5"
            strokeWidth={activeTab === 'settings' ? 2.4 : 1.9}
          />
          <span>Lock</span>
        </button>
      </div>
    </nav>
  );
}
