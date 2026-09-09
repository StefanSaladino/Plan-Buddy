import { useEffect, useState } from 'react';
import { AppIcon } from '../ui/AppIcon';
import {
  ACTIVITY_CATEGORY_LABELS,
  type Activity,
  type ActivityCategory,
  type ActivityStatus,
  type ActivityValues,
} from '../../types/activity';

interface ActivityFormProps {
  activity: Activity | null;
  submitting: boolean;
  serverError: string | null;
  onCancel: () => void;
  onSubmit: (values: ActivityValues) => Promise<void>;
}

const categories = Object.entries(
  ACTIVITY_CATEGORY_LABELS,
) as Array<[ActivityCategory, string]>;

const emptyValues: ActivityValues = {
  title: '',
  category: 'other',
  location: '',
  websiteUrl: '',
  description: '',
  status: 'saved',
  plannedFor: '',
  isFavorite: false,
};

function toLocalDateTimeInput(value: string | null): string {
  if (!value) return '';

  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60_000);

  return localDate.toISOString().slice(0, 16);
}

export function ActivityForm({
  activity,
  submitting,
  serverError,
  onCancel,
  onSubmit,
}: ActivityFormProps) {
  const [values, setValues] = useState<ActivityValues>(emptyValues);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setValues(
      activity
        ? {
            title: activity.title,
            category: activity.category,
            location: activity.location ?? '',
            websiteUrl: activity.website_url ?? '',
            description: activity.description ?? '',
            status: activity.status,
            plannedFor: toLocalDateTimeInput(activity.planned_for),
            isFavorite: activity.is_favorite,
          }
        : emptyValues,
    );
    setValidationError(null);
  }, [activity]);

  const updateStatus = (status: ActivityStatus) => {
    setValues((current) => ({
      ...current,
      status,
      plannedFor: status === 'planned' ? current.plannedFor : '',
    }));
  };

  const submitForm = async () => {
    const title = values.title.trim();

    if (!title) {
      setValidationError('Give the activity a title first.');
      return;
    }

    if (title.length > 140) {
      setValidationError('Keep the title to 140 characters or fewer.');
      return;
    }

    if (values.status === 'planned' && !values.plannedFor) {
      setValidationError('Choose a date and time for a planned activity.');
      return;
    }

    setValidationError(null);
    await onSubmit({ ...values, title });
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <section
        className="idea-form-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-form-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="idea-form-card__header">
          <div>
            <p className="section-heading__eyebrow">
              {activity ? 'Update activity' : 'New activity'}
            </p>
            <h2 id="activity-form-title">
              {activity ? 'Edit activity' : 'Add an activity'}
            </h2>
          </div>

          <button
            className="icon-button"
            type="button"
            onClick={onCancel}
            aria-label="Close form"
          >
            <AppIcon name="close" size={19} />
          </button>
        </header>

        <div className="form-stack">
          <label className="field-group">
            <span>Activity</span>
            <input
              autoFocus
              type="text"
              maxLength={140}
              value={values.title}
              placeholder="Try a new hiking trail"
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
            />
          </label>

          <label className="field-group">
            <span>Category</span>
            <select
              value={values.category}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  category: event.target.value as ActivityCategory,
                }))
              }
            >
              {categories.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="field-group">
            <span>
              Location <small>optional</small>
            </span>
            <input
              type="text"
              maxLength={160}
              value={values.location}
              placeholder="Toronto, ON"
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  location: event.target.value,
                }))
              }
            />
          </label>

          <label className="field-group">
            <span>
              Website <small>optional</small>
            </span>
            <input
              type="url"
              inputMode="url"
              value={values.websiteUrl}
              placeholder="https://..."
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  websiteUrl: event.target.value,
                }))
              }
            />
          </label>

          <label className="field-group">
            <span>
              Details <small>optional</small>
            </span>
            <textarea
              rows={4}
              maxLength={1500}
              value={values.description}
              placeholder="Add anything worth remembering."
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </label>

          <fieldset className="field-group field-group--fieldset">
            <legend>Status</legend>
            <div className="segmented-control">
              {(
                [
                  ['saved', 'Saved'],
                  ['planned', 'Planned'],
                  ['done', 'Done'],
                ] as const
              ).map(([value, label]) => (
                <button
                  className={values.status === value ? 'is-active' : ''}
                  type="button"
                  key={value}
                  aria-pressed={values.status === value}
                  onClick={() => updateStatus(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {values.status === 'planned' ? (
            <label className="field-group">
              <span>When?</span>
              <span className="date-input-shell">
                <input
                  type="datetime-local"
                  value={values.plannedFor}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      plannedFor: event.target.value,
                    }))
                  }
                />
              </span>
            </label>
          ) : null}

          <label className="favorite-check">
            <input
              type="checkbox"
              checked={values.isFavorite}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  isFavorite: event.target.checked,
                }))
              }
            />
            <span aria-hidden="true">★</span>
            Mark as a favourite
          </label>

          {validationError || serverError ? (
            <p className="form-message form-message--error" role="alert">
              {validationError ?? serverError}
            </p>
          ) : null}
        </div>

        <footer className="idea-form-card__actions">
          <button
            className="secondary-button"
            type="button"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            className="primary-button"
            type="button"
            onClick={() => void submitForm()}
            disabled={submitting}
          >
            {submitting
              ? 'Saving…'
              : activity
                ? 'Save changes'
                : 'Add activity'}
          </button>
        </footer>
      </section>
    </div>
  );
}
