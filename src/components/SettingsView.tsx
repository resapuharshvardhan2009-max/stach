import { useState } from 'react';
import {
  AlertTriangle,
  Download,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import type { ThemeMode } from '../types/stash';
import { evaluatePassphraseStrength } from '../utils/crypto';
import { validatePassphrasePair } from '../utils/stashLogic';

interface SettingsViewProps {
  theme: ThemeMode;
  hasPassphrase: boolean;
  itemCount: number;
  folderCount: number;
  onToggleTheme: () => void;
  onSetPassphrase: (passphrase: string) => Promise<void>;
  onLockNow: () => Promise<void>;
  onRemovePassphrase: () => void;
  onExportBackup: () => void;
  onRequestWipeAll: () => void;
}

export function SettingsView({
  theme,
  hasPassphrase,
  itemCount,
  folderCount,
  onToggleTheme,
  onSetPassphrase,
  onLockNow,
  onRemovePassphrase,
  onExportBackup,
  onRequestWipeAll,
}: SettingsViewProps) {
  const [newPassphrase, setNewPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [acknowledgedWarning, setAcknowledgedWarning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strength = evaluatePassphraseStrength(newPassphrase);

  const handleSavePassphrase = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    const validationError = validatePassphrasePair(newPassphrase, confirmPassphrase);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!acknowledgedWarning) {
      setError('Please confirm that you understand lost passphrases cannot be recovered.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSetPassphrase(newPassphrase);
      setNewPassphrase('');
      setConfirmPassphrase('');
      setAcknowledgedWarning(false);
      setStatusMessage(
        hasPassphrase
          ? 'Passphrase updated and your stash is re-encrypted.'
          : 'Passphrase saved. Your stash is encrypted and ready to lock.'
      );
    } catch {
      setError('Could not encrypt your stash right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      {/* Appearance Card */}
      <section className="rounded-[28px] border border-[#e6def4] dark:border-[#2e283f] bg-white/90 dark:bg-[#191522]/90 p-6 shadow-[0_8px_28px_-14px_rgba(28,24,36,0.12)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1c1824] dark:text-white">
              Appearance
            </h2>
            <p className="mt-1 text-sm text-[#5e566d] dark:text-[#b4aac5]">
              Switch between soft daylight and cozy dark mode.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl bg-[#f3eef9] dark:bg-[#272136] px-4 py-2.5 text-sm font-semibold text-[#1c1824] dark:text-white transition-transform active:scale-95 cursor-pointer"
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
      </section>

      {/* Passphrase & Encryption Card */}
      <section className="rounded-[28px] border border-[#e6def4] dark:border-[#2e283f] bg-white/90 dark:bg-[#191522]/90 p-6 shadow-[0_8px_28px_-14px_rgba(28,24,36,0.12)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1c1824] dark:text-white">
              Passphrase lock
            </h2>
            <p className="mt-1 text-sm text-[#5e566d] dark:text-[#b4aac5]">
              {hasPassphrase
                ? 'Your notes and files are protected with AES-256 encryption on this device.'
                : 'Add a passphrase to encrypt your notes and files locally in this browser.'}
            </p>
          </div>
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              hasPassphrase
                ? 'bg-[#e6f7d2] text-[#365314] dark:bg-[#283c17] dark:text-[#d9f99d]'
                : 'bg-[#ede7fb] text-[#4c1d95] dark:bg-[#31264d] dark:text-[#ddd6fe]'
            }`}
          >
            {hasPassphrase ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <Lock className="h-5 w-5" />
            )}
          </div>
        </div>

        {/* Serious warning block */}
        <div className="mt-4 rounded-2xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/35 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
            <div className="text-sm leading-relaxed text-amber-950 dark:text-amber-100">
              <strong className="font-semibold">Important security warning:</strong>{' '}
              There is no password reset, cloud copy, or support recovery. If you
              forget your passphrase, every encrypted note and file in this stash
              will be permanently unreadable.
            </div>
          </div>
        </div>

        {hasPassphrase && (
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onLockNow}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#1c1824] dark:bg-[#c4b5fd] px-5 py-2.5 text-sm font-semibold text-white dark:text-[#1c1824] transition-transform active:scale-[0.98] cursor-pointer"
            >
              <Lock className="h-4 w-4" />
              <span>Lock stash now</span>
            </button>
            <button
              type="button"
              onClick={onRemovePassphrase}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#dfd8ec] dark:border-[#342c44] px-4 py-2.5 text-sm font-semibold text-[#4a4358] dark:text-[#cdc5dc] hover:bg-[#f4f0fa] dark:hover:bg-[#262033] cursor-pointer"
            >
              Remove passphrase
            </button>
          </div>
        )}

        <form onSubmit={handleSavePassphrase} className="mt-5 space-y-3.5 border-t border-[#efe9f8] dark:border-[#2a2438] pt-5">
          <h3 className="text-sm font-semibold text-[#1c1824] dark:text-white">
            {hasPassphrase ? 'Change passphrase' : 'Set a passphrase'}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-passphrase"
                className="block text-xs font-semibold text-[#5e566d] dark:text-[#b4aac5]"
              >
                New passphrase
              </label>
              <input
                id="new-passphrase"
                type="password"
                value={newPassphrase}
                onChange={(e) => {
                  setNewPassphrase(e.target.value);
                  setError(null);
                  setStatusMessage(null);
                }}
                placeholder="At least 6 characters"
                className="mt-1.5 w-full rounded-2xl border border-[#e0d8ef] dark:border-[#342c44] bg-[#faf8fe] dark:bg-[#13101a] px-4 py-2.5 text-sm text-[#1c1824] dark:text-white placeholder:text-[#8f86a0] focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-passphrase"
                className="block text-xs font-semibold text-[#5e566d] dark:text-[#b4aac5]"
              >
                Confirm passphrase
              </label>
              <input
                id="confirm-passphrase"
                type="password"
                value={confirmPassphrase}
                onChange={(e) => {
                  setConfirmPassphrase(e.target.value);
                  setError(null);
                  setStatusMessage(null);
                }}
                placeholder="Re-type passphrase"
                className="mt-1.5 w-full rounded-2xl border border-[#e0d8ef] dark:border-[#342c44] bg-[#faf8fe] dark:bg-[#13101a] px-4 py-2.5 text-sm text-[#1c1824] dark:text-white placeholder:text-[#8f86a0] focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>
          </div>

          {newPassphrase && (
            <div className="flex items-center gap-3">
              <div className="flex flex-1 gap-1.5">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 flex-1 rounded-full ${
                      strength.score >= step
                        ? strength.level === 'strong'
                          ? 'bg-emerald-500'
                          : strength.level === 'okay'
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                        : 'bg-[#e6def4] dark:bg-[#312a40]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-[#5e566d] dark:text-[#b4aac5]">
                {strength.label}
              </span>
            </div>
          )}

          <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-sm text-[#3c3549] dark:text-[#d1c9de]">
            <input
              type="checkbox"
              checked={acknowledgedWarning}
              onChange={(e) => {
                setAcknowledgedWarning(e.target.checked);
                setError(null);
              }}
              className="mt-1 h-4 w-4 accent-[#1c1824] dark:accent-[#c4b5fd]"
            />
            <span>
              I understand that if I forget my passphrase, my encrypted stash cannot
              be recovered.
            </span>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-300"
            >
              {error}
            </p>
          )}

          {statusMessage && (
            <p
              role="status"
              className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-sm font-medium text-emerald-800 dark:text-emerald-200"
            >
              {statusMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] rounded-2xl bg-[#1c1824] dark:bg-[#c4b5fd] px-5 py-2.5 text-sm font-semibold text-white dark:text-[#1c1824] transition-transform active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            {busy ? 'Encrypting...' : hasPassphrase ? 'Update passphrase' : 'Enable lock'}
          </button>
        </form>
      </section>

      {/* Data & Danger Zone */}
      <section className="rounded-[28px] border border-[#e6def4] dark:border-[#2e283f] bg-white/90 dark:bg-[#191522]/90 p-6 shadow-[0_8px_28px_-14px_rgba(28,24,36,0.12)]">
        <h2 className="font-display text-xl font-bold text-[#1c1824] dark:text-white">
          Your data
        </h2>
        <p className="mt-1 text-sm text-[#5e566d] dark:text-[#b4aac5] tabular-nums">
          {itemCount} {itemCount === 1 ? 'item' : 'items'} · {folderCount}{' '}
          {folderCount === 1 ? 'folder' : 'folders'} stored on this device.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#dfd8ec] dark:border-[#342c44] px-4 py-2.5 text-sm font-semibold text-[#1c1824] dark:text-white hover:bg-[#f4f0fa] dark:hover:bg-[#262033] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Export notes backup</span>
          </button>

          <button
            type="button"
            onClick={onRequestWipeAll}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-sm font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>Erase everything</span>
          </button>
        </div>
      </section>
    </div>
  );
}
