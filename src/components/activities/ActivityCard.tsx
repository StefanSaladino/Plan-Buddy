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
    <article className={`date-idea-card date-idea-card--${activity.status}`}>
      <header className="date-idea-card__header">
        <span className={`status-badge status-badge--${activity.status}`}>
          {statusLabels[activity.status]}
        </span>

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
          <span aria-hidden="true">★</span>
        </button>
      </header>

      <div className="date-idea-card__body">
        <p className="section-heading__eyebrow">
          {ACTIVITY_CATEGORY_LABELS[activity.category]}
        </p>

        <h3>{activity.title}</h3>

        {activity.description ? <p>{activity.description}</p> : null}

        {activity.location ? (
          <p className="date-idea-card__date">
            <AppIcon name="places" size={17} />
            {activity.location}
          </p>
        ) : null}

        {activity.status === 'planned' && activity.planned_for ? (
          <p className="date-idea-card__date">
            <AppIcon name="calendar" size={17} />
            {formatPlannedDate(activity.planned_for)}
          </p>
        ) : null}

        {activity.website_url ? (
          <p className="date-idea-card__date">
            <AppIcon name="external-link" size={17} />
            <a
              href={activity.website_url}
              target="_blank"
              rel="noreferrer"
            >
              Open website
            </a>
          </p>
        ) : null}
      </div>

      <footer className="date-idea-card__actions">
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
