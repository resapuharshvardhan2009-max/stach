import { useState } from 'react';
import { AlertTriangle, Eye, EyeOff, Lock, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../types/stash';

interface LockScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onUnlock: (passphrase: string) => Promise<boolean>;
  onRequestResetVault: () => void;
}

export function LockScreen({
  theme,
  onToggleTheme,
  onUnlock,
  onRequestResetVault,
}: LockScreenProps) {
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase) {
      setError('Enter your passphrase to unlock.');
      return;
    }
    setUnlocking(true);
    setError(null);
    const ok = await onUnlock(passphrase);
    setUnlocking(false);
    if (!ok) {
      setError('Wrong passphrase. Please check and try again.');
      setShake(false);
      requestAnimationFrame(() => setShake(true));
    }
  };

  return (
    <div className="stash-canvas-bg flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed right-5 top-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#e5def2] dark:border-[#2e273e] bg-white/85 dark:bg-[#191523]/85 text-[#1c1824] dark:text-white backdrop-blur-md transition-transform active:scale-95 cursor-pointer"
      >
        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>

      <div
        className={`w-full max-w-md rounded-[34px] border border-white/80 dark:border-[#2d263d] bg-white/90 dark:bg-[#181422]/90 p-8 shadow-[0_24px_60px_-20px_rgba(44,32,78,0.22)] backdrop-blur-xl ${
          shake ? 'animate-lock-shake' : 'animate-note-pop'
        }`}
        onAnimationEnd={() => setShake(false)}
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#ede7fb] dark:bg-[#31264d] text-[#4c1d95] dark:text-[#ddd6fe]">
          <Lock className="h-7 w-7" />
        </div>

        <h1 className="mt-5 text-center font-display text-3xl font-extrabold tracking-tight text-[#1c1824] dark:text-white">
          Locked in 🔒
        </h1>
        <p className="mt-2 text-center text-[15px] text-balance text-[#5e566d] dark:text-[#b4aac5]">
          Enter your passphrase to decrypt your notes and files.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="relative">
            <label htmlFor="unlock-passphrase" className="sr-only">
              Passphrase
            </label>
            <input
              id="unlock-passphrase"
              type={showPassphrase ? 'text' : 'password'}
              value={passphrase}
              onChange={(e) => {
                setPassphrase(e.target.value);
                setError(null);
              }}
              placeholder="Your passphrase"
              autoFocus
              className="w-full rounded-2xl border border-[#dcd4ec] dark:border-[#342c44] bg-[#faf8fe] dark:bg-[#120f1a] px-4 py-3.5 pr-12 text-[15px] text-[#1c1824] dark:text-white placeholder:text-[#8f86a0] focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
            <button
              type="button"
              onClick={() => setShowPassphrase((v) => !v)}
              aria-label={showPassphrase ? 'Hide passphrase' : 'Show passphrase'}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-xl text-[#6c647b] dark:text-[#a89fba] hover:bg-[#efeaf7] dark:hover:bg-[#241e32] cursor-pointer"
            >
              {showPassphrase ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={unlocking}
            className="min-h-[48px] w-full rounded-2xl bg-[#1c1824] dark:bg-[#c4b5fd] px-6 py-3 text-sm font-semibold text-white dark:text-[#1c1824] transition-transform active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            {unlocking ? 'Unlocking...' : 'Unlock stash'}
          </button>
        </form>

        <div className="mt-7 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <div className="text-xs leading-relaxed text-amber-950 dark:text-amber-100">
              <span className="font-semibold">Passphrases cannot be recovered.</span>{' '}
              Your stash is encrypted locally on this device. If you forget your
              passphrase, the only option is to permanently erase the vault and
              start over.
            </div>
          </div>
          <button
            type="button"
            onClick={onRequestResetVault}
            className="mt-3 text-xs font-semibold text-red-700 dark:text-red-300 underline underline-offset-2 hover:opacity-80 cursor-pointer"
          >
            Forgot passphrase? Erase vault
          </button>
        </div>
      </div>
    </div>
  );
}
