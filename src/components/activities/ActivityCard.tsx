import { AppIcon } from '../ui/AppIcon';
import {
  ACTIVITY_CATEGORY_LABELS,
  type Activity,
} from '../../types/activity';

interface ActivityCardProps {
  activity: Activity;
  busy: boolean;
  onEdit: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onToggleFavorite: (activity: Activity) => Promise<void>;
  onMarkComplete: (activity: Activity) => Promise<void>;
  onReopen: (activity: Activity) => Promise<void>;
}

const statusLabels = {
  saved: 'Saved',
  planned: 'Planned',
  done: 'Done',
} as const;

function formatPlannedDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function ActivityCard({
  activity,
  busy,
  onEdit,
  onDelete,
  onToggleFavorite,
  onMarkComplete,
  onReopen,
}: ActivityCardProps) {
  return (
    <article className={`activity-card activity-card--${activity.status}`}>
      <header className="activity-card__header">
        <div className="activity-card__badges">
          <span className={`status-badge status-badge--${activity.status}`}>
            {statusLabels[activity.status]}
          </span>
          <span className="category-label">
            {ACTIVITY_CATEGORY_LABELS[activity.category]}
          </span>
        </div>

        <button
          className={`favorite-button${activity.is_favorite ? ' is-active' : ''}`}
          type="button"
          disabled={busy}
          aria-label={
            activity.is_favorite
              ? 'Remove from favourites'
              : 'Add to favourites'
          }
          aria-pressed={activity.is_favorite}
          onClick={() => void onToggleFavorite(activity)}
        >
          <AppIcon name="star" size={18} />
        </button>
      </header>

      <div className="activity-card__body">
        <h3>{activity.title}</h3>

        {activity.description ? <p>{activity.description}</p> : null}

        <div className="activity-card__meta">
          {activity.location ? (
            <span>
              <AppIcon name="places" size={16} />
              {activity.location}
            </span>
          ) : null}

          {activity.status === 'planned' && activity.planned_for ? (
            <span>
              <AppIcon name="calendar" size={16} />
              {formatPlannedDate(activity.planned_for)}
            </span>
          ) : null}

          {activity.website_url ? (
            <a href={activity.website_url} target="_blank" rel="noreferrer">
              <AppIcon name="external-link" size={16} />
              Website
            </a>
          ) : null}
        </div>
      </div>

      <footer className="activity-card__actions">
        <button
          className="text-button"
          type="button"
          disabled={busy}
          onClick={() => onEdit(activity)}
        >
          <AppIcon name="edit" size={17} />
          Edit
        </button>

        {activity.status === 'done' ? (
          <button
            className="text-button"
            type="button"
            disabled={busy}
            onClick={() => void onReopen(activity)}
          >
            <AppIcon name="undo" size={17} />
            Reopen
          </button>
        ) : (
          <button
            className="text-button"
            type="button"
            disabled={busy}
            onClick={() => void onMarkComplete(activity)}
          >
            <AppIcon name="check" size={17} />
            Complete
          </button>
        )}

        <button
          className="text-button text-button--danger"
          type="button"
          disabled={busy}
          onClick={() => onDelete(activity)}
        >
          <AppIcon name="trash" size={17} />
          Delete
        </button>
      </footer>
    </article>
  );
}
