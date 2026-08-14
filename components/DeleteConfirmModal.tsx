'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faExclamationTriangle, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  participantName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting?: boolean;
}

export default function DeleteConfirmModal({
  isOpen,
  participantName,
  onConfirm,
  onCancel,
  isDeleting = false,
}: DeleteConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl glass-card border border-white/20 p-6 shadow-2xl space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 border border-rose-500/30">
          <FontAwesomeIcon icon={faExclamationTriangle} className="h-6 w-6" />
        </div>

        <div className="space-y-1.5">
          <h3 className="text-xl font-extrabold text-white">Delete Participant?</h3>
          <p className="text-xs sm:text-sm text-slate-300">
            Are you sure you want to delete <strong className="text-white font-bold">{participantName}</strong>? This action cannot be undone and will revoke their event QR pass.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="flex items-center justify-center space-x-2 py-3 px-4 rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 font-bold text-xs sm:text-sm transition-colors"
          >
            <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
            <span>Cancel</span>
          </button>

          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-rose-600/30 transition-all active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faTrash} className="h-4 w-4" />
            <span>{isDeleting ? 'Deleting...' : 'Yes, Delete'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
