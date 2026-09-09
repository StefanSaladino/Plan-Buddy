import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityCard } from '../components/activities/ActivityCard';
import { ActivityFilters } from '../components/activities/ActivityFilters';
import { ActivityForm } from '../components/activities/ActivityForm';
import { DeleteActivityDialog } from '../components/activities/DeleteActivityDialog';
import { AppIcon } from '../components/ui/AppIcon';
import { useSpace } from '../hooks/useSpace';
import {
  createActivity,
  deleteActivity,
  listActivities,
  patchActivity,
  updateActivity,
} from '../services/activityService';
import type {
  Activity,
  ActivityCategory,
  ActivityFilter,
  ActivityValues,
} from '../types/activity';

function sortActivities(activities: Activity[]): Activity[] {
  return [...activities].sort((first, second) => {
    if (first.is_favorite !== second.is_favorite) {
      return first.is_favorite ? -1 : 1;
    }

    if (first.status === 'planned' && second.status !== 'planned') return -1;
    if (second.status === 'planned' && first.status !== 'planned') return 1;

    if (first.planned_for && second.planned_for) {
      return (
        new Date(first.planned_for).getTime() -
        new Date(second.planned_for).getTime()
      );
    }

    return new Date(second.updated_at).getTime() - new Date(first.updated_at).getTime();
  });
}

const categories: ActivityCategory[] = [
  'indoor',
  'outdoor',
  'food',
  'entertainment',
  'travel',
  'sports',
  'other',
];

export function ActivitiesPage() {
  const { workspace, refreshWorkspace } = useSpace();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [activityToDelete, setActivityToDelete] = useState<Activity | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busyActivityId, setBusyActivityId] = useState<string | null>(null);

  const activeSpaceId = workspace?.activeSpace.id ?? null;

  const loadSavedActivities = useCallback(async () => {
    if (!activeSpaceId) return;

    setLoading(true);
    setLoadError(null);

    try {
      setActivities(sortActivities(await listActivities(activeSpaceId)));
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Unable to load activities.',
      );
    } finally {
      setLoading(false);
    }
  }, [activeSpaceId]);

  useEffect(() => {
    void loadSavedActivities();
  }, [loadSavedActivities]);

  const counts = useMemo<Record<ActivityFilter, number>>(() => {
    const result = {
      all: activities.length,
      saved: activities.filter((activity) => activity.status === 'saved').length,
      planned: activities.filter((activity) => activity.status === 'planned').length,
      done: activities.filter((activity) => activity.status === 'done').length,
      favorites: activities.filter((activity) => activity.is_favorite).length,
      indoor: 0,
      outdoor: 0,
      food: 0,
      entertainment: 0,
      travel: 0,
      sports: 0,
      other: 0,
    };

    for (const category of categories) {
      result[category] = activities.filter(
        (activity) => activity.category === category,
      ).length;
    }

    return result;
  }, [activities]);

  const visibleActivities = useMemo(() => {
    if (filter === 'all') return activities;

    if (filter === 'favorites') {
      return activities.filter((activity) => activity.is_favorite);
    }

    if (filter === 'saved' || filter === 'planned' || filter === 'done') {
      return activities.filter((activity) => activity.status === filter);
    }

    return activities.filter((activity) => activity.category === filter);
  }, [activities, filter]);

  const closeForm = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingActivity(null);
    setFormError(null);
  };

  const openCreateForm = () => {
    setEditingActivity(null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (activity: Activity) => {
    setEditingActivity(activity);
    setFormError(null);
    setFormOpen(true);
  };

  const saveActivity = async (values: ActivityValues) => {
    if (!workspace) return;

    setSubmitting(true);
    setFormError(null);

    try {
      if (editingActivity) {
        const updatedActivity = await updateActivity({
          spaceId: workspace.activeSpace.id,
          activityId: editingActivity.id,
          values,
        });

        setActivities((current) =>
          sortActivities(
            current.map((activity) =>
              activity.id === updatedActivity.id
                ? updatedActivity
                : activity,
            ),
          ),
        );
      } else {
        const createdActivity = await createActivity({
          spaceId: workspace.activeSpace.id,
          currentUserId: workspace.currentMember.user_id,
          values,
        });

        setActivities((current) =>
          sortActivities([createdActivity, ...current]),
        );
      }

      setFormOpen(false);
      setEditingActivity(null);
      setFormError(null);
      void refreshWorkspace();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Unable to save this activity.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const runQuickUpdate = async (
    activity: Activity,
    patch: Partial<
      Pick<Activity, 'is_favorite' | 'status' | 'planned_for'>
    >,
  ) => {
    if (!workspace) return;

    setBusyActivityId(activity.id);
    setLoadError(null);

    try {
      const updatedActivity = await patchActivity(
        workspace.activeSpace.id,
        activity.id,
        patch,
      );

      setActivities((current) =>
        sortActivities(
          current.map((currentActivity) =>
            currentActivity.id === updatedActivity.id
              ? updatedActivity
              : currentActivity,
          ),
        ),
      );

      void refreshWorkspace();
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Unable to update this activity.',
      );
    } finally {
      setBusyActivityId(null);
    }
  };

  const confirmDelete = async () => {
    if (!workspace || !activityToDelete) return;

    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteActivity(workspace.activeSpace.id, activityToDelete.id);
      setActivities((current) =>
        current.filter((activity) => activity.id !== activityToDelete.id),
      );
      setActivityToDelete(null);
      void refreshWorkspace();
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'Unable to delete this activity.',
      );
    } finally {
      setDeleting(false);
    }
  };

  if (!workspace) return null;

  return (
    <div className="page-stack">
      <section className="page-toolbar">
        <div>
          <p className="section-heading__eyebrow">Things to do</p>
          <h2>Activities</h2>
        </div>

        <button
          className="compact-button"
          type="button"
          onClick={openCreateForm}
        >
          <AppIcon name="plus" size={18} />
          Add activity
        </button>
      </section>

      <ActivityFilters
        activeFilter={filter}
        counts={counts}
        onChange={setFilter}
      />

      {loadError ? (
        <section className="inline-error" role="alert">
          <div>
            <strong>Something went wrong</strong>
            <p>{loadError}</p>
          </div>

          <button
            className="secondary-button"
            type="button"
            onClick={() => void loadSavedActivities()}
          >
            Try again
          </button>
        </section>
      ) : null}

      {loading ? (
        <section className="empty-state empty-state--compact" aria-live="polite">
          <span className="empty-state__mark" aria-hidden="true">
            +
          </span>
          <h3>Loading activities…</h3>
        </section>
      ) : visibleActivities.length > 0 ? (
        <section className="date-idea-grid" aria-label="Activities">
          {visibleActivities.map((activity) => (
            <ActivityCard
              activity={activity}
              busy={busyActivityId === activity.id}
              key={activity.id}
              onEdit={openEditForm}
              onDelete={(selectedActivity) => {
                setDeleteError(null);
                setActivityToDelete(selectedActivity);
              }}
              onToggleFavorite={(selectedActivity) =>
                runQuickUpdate(selectedActivity, {
                  is_favorite: !selectedActivity.is_favorite,
                })
              }
              onMarkComplete={(selectedActivity) =>
                runQuickUpdate(selectedActivity, {
                  status: 'done',
                  planned_for: null,
                })
              }
              onReopen={(selectedActivity) =>
                runQuickUpdate(selectedActivity, {
                  status: 'saved',
                  planned_for: null,
                })
              }
            />
          ))}
        </section>
      ) : (
        <section className="empty-state">
          <span className="empty-state__mark" aria-hidden="true">
            +
          </span>

          <h3>
            {activities.length === 0
              ? 'No activities saved yet'
              : 'Nothing in this filter yet'}
          </h3>

          <p>
            {activities.length === 0
              ? 'Save anything you may want to do later, from a quick local outing to a future trip.'
              : 'Try another filter or add something new.'}
          </p>

          {activities.length === 0 ? (
            <button
              className="primary-button empty-state__button"
              type="button"
              onClick={openCreateForm}
            >
              <AppIcon name="plus" size={18} />
              Add your first activity
            </button>
          ) : null}
        </section>
      )}

      {formOpen ? (
        <ActivityForm
          activity={editingActivity}
          submitting={submitting}
          serverError={formError}
          onCancel={closeForm}
          onSubmit={saveActivity}
        />
      ) : null}

      {activityToDelete ? (
        <DeleteActivityDialog
          activity={activityToDelete}
          deleting={deleting}
          error={deleteError}
          onCancel={() => {
            if (deleting) return;
            setActivityToDelete(null);
            setDeleteError(null);
          }}
          onConfirm={confirmDelete}
        />
      ) : null}
    </div>
  );
}
