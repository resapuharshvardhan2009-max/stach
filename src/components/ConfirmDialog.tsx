import { AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  consequence?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning';
  extraContent?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  consequence,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  extraContent,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  const isDanger = tone === 'danger';

  return (
    <div
      className="animate-modal-fade fixed inset-0 z-[70] flex items-center justify-center bg-[#120f19]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="animate-sheet-up w-full max-w-md rounded-[28px] border border-red-200 dark:border-red-900/60 bg-white dark:bg-[#1a1624] p-6 shadow-2xl">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              isDanger
                ? 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2
              id="confirm-dialog-title"
              className="font-display text-xl font-bold leading-tight text-[#1c1824] dark:text-white"
            >
              {title}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#463f54] dark:text-[#cfc7dc]">
              {description}
            </p>
          </div>
        </div>

        {consequence && (
          <div
            className={`mt-4 rounded-2xl border p-3.5 text-sm font-medium leading-relaxed ${
              isDanger
                ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200'
                : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
            }`}
          >
            {consequence}
          </div>
        )}

        {extraContent && <div className="mt-4">{extraContent}</div>}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-2xl border border-[#dfd8ec] dark:border-[#342c44] px-5 py-2.5 text-sm font-semibold text-[#1c1824] dark:text-white transition-colors hover:bg-[#f4f0fa] dark:hover:bg-[#262033] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] rounded-2xl px-5 py-2.5 text-sm font-semibold text-white transition-transform active:scale-[0.98] cursor-pointer ${
              isDanger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
