interface ConfirmSpaceActionDialogProps {
  eyebrow: string;
  title: string;
  description: string;
  confirmLabel: string;
  busyLabel: string;
  busy: boolean;
  error: string | null;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmSpaceActionDialog({
  eyebrow,
  title,
  description,
  confirmLabel,
  busyLabel,
  busy,
  error,
  danger = true,
  onCancel,
  onConfirm,
}: ConfirmSpaceActionDialogProps) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <section
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="space-action-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <p className="section-heading__eyebrow">{eyebrow}</p>
        <h2 id="space-action-title">{title}</h2>
        <p>{description}</p>

        {error ? (
          <p className="form-message form-message--error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="confirm-dialog__actions">
          <button
            className="secondary-button"
            type="button"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>

          <button
            className={danger ? 'danger-button' : 'primary-button'}
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
