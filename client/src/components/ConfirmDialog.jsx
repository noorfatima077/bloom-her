import Modal from './Modal';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Delete',
  busyLabel = 'Deleting...',
  cancelLabel = 'Cancel',
  danger = true,
  busy,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="text-sm text-muted">{message}</p>
      <div className="flex justify-end gap-3 mt-6">
        <button className="btn-soft" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button
          className={
            danger
              ? 'rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-medium px-5 py-2.5 disabled:opacity-60'
              : 'btn-primary'
          }
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}