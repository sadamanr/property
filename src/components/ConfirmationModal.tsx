import { AlertTriangle, X } from 'lucide-react';

export interface ConfirmationRequest {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  details?: string[];
  onConfirm: () => Promise<void> | void;
  onCancel?: () => void;
}

interface ConfirmationModalProps {
  request: ConfirmationRequest | null;
  busy?: boolean;
  onCancel: () => void;
  onProceed: () => void;
}

export function ConfirmationModal({
  request,
  busy = false,
  onCancel,
  onProceed,
}: ConfirmationModalProps) {
  if (!request) return null;

  const isDanger = request.tone === 'danger';

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={busy ? undefined : onCancel}
    >
      <div
        className="bg-white border border-neutral-200 rounded-t-3xl sm:rounded-xl w-full max-w-md p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center -mt-2 mb-1">
          <div className="w-10 h-1 bg-neutral-300 rounded-full" />
        </div>

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {isDanger && (
              <div className="w-9 h-9 rounded-lg bg-red-50 text-red-700 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-4 h-4" />
              </div>
            )}
            <div>
              <h3
                id="confirm-modal-title"
                className="text-base font-semibold text-[#14181F]"
              >
                {request.title}
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed mt-1">
                {request.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Tutup dialog konfirmasi"
            className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {request.details && request.details.length > 0 && (
          <ul className="bg-neutral-50 border border-neutral-200 rounded-xl sm:rounded-lg p-3 space-y-1 text-xs text-neutral-700">
            {request.details.map((line, i) => (
              <li key={i} className="truncate">
                · {line}
              </li>
            ))}
          </ul>
        )}

        <div className="pt-2 pb-safe flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 rounded-xl sm:rounded-lg hover:bg-neutral-50 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {request.cancelLabel || 'Batal'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onProceed}
            className={`min-h-[44px] px-4 py-2 text-xs font-medium text-white rounded-xl sm:rounded-lg disabled:opacity-60 transition-colors cursor-pointer ${
              isDanger
                ? 'bg-red-700 hover:bg-red-800'
                : 'bg-[#0F5132] hover:bg-[#0B3D25]'
            }`}
          >
            {busy ? 'Memproses...' : request.confirmLabel || 'Konfirmasi'}
          </button>
        </div>
      </div>
    </div>
  );
}
