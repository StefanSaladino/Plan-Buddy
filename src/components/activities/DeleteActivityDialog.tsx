import type { Activity } from '../../types/activity';

interface DeleteActivityDialogProps {
  activity: Activity;
  deleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteActivityDialog({
  activity,
  deleting,
  error,
  onCancel,
  onConfirm,
}: DeleteActivityDialogProps) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <section
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-activity-title"
        aria-describedby="delete-activity-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <p className="section-heading__eyebrow">Remove activity</p>
        <h2 id="delete-activity-title">Delete “{activity.title}”?</h2>
        <p id="delete-activity-description">
          This permanently removes the activity from this space.
        </p>

        {error ? (
          <p className="form-message form-message--error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="confirm-dialog__actions">
          <button
            className="secondary-button"
            type="button"
            onClick={onCancel}
            disabled={deleting}
          >
            Keep it
          </button>

          <button
            className="danger-button"
            type="button"
            onClick={() => void onConfirm()}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete activity'}
          </button>
        </div>
      </section>
    </div>
  );
}
