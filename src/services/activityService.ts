import { normalizeExternalUrl } from '../lib/placeLinks';
import { supabase } from '../lib/supabase';
import type { Activity, ActivityValues } from '../types/activity';

interface CreateActivityOptions {
  spaceId: string;
  currentUserId: string;
  values: ActivityValues;
}

interface UpdateActivityOptions {
  spaceId: string;
  activityId: string;
  values: ActivityValues;
}

const activityColumns =
  'id, space_id, created_by, title, category, location, website_url, description, status, planned_for, is_favorite, created_at, updated_at';

function toError(error: unknown, fallbackMessage: string): Error {
  if (error instanceof Error) return error;
  return new Error(fallbackMessage);
}

function toDatabaseTimestamp(value: string): string | null {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error('The planned date is invalid.');
  }

  return date.toISOString();
}

function buildActivityPayload(values: ActivityValues) {
  return {
    title: values.title.trim(),
    category: values.category,
    location: values.location.trim() || null,
    website_url: normalizeExternalUrl(values.websiteUrl),
    description: values.description.trim() || null,
    status: values.status,
    planned_for:
      values.status === 'planned'
        ? toDatabaseTimestamp(values.plannedFor)
        : null,
    is_favorite: values.isFavorite,
  };
}

export async function listActivities(spaceId: string): Promise<Activity[]> {
  const result = await supabase
    .from('activities')
    .select(activityColumns)
    .eq('space_id', spaceId)
    .order('is_favorite', { ascending: false })
    .order('planned_for', { ascending: true, nullsFirst: false })
    .order('updated_at', { ascending: false })
    .returns<Activity[]>();

  if (result.error) {
    throw toError(result.error, 'Unable to load activities.');
  }

  return result.data;
}

export async function createActivity({
  spaceId,
  currentUserId,
  values,
}: CreateActivityOptions): Promise<Activity> {
  const result = await supabase
    .from('activities')
    .insert({
      space_id: spaceId,
      created_by: currentUserId,
      ...buildActivityPayload(values),
    })
    .select(activityColumns)
    .single<Activity>();

  if (result.error) {
    throw toError(result.error, 'Unable to add this activity.');
  }

  return result.data;
}

export async function updateActivity({
  spaceId,
  activityId,
  values,
}: UpdateActivityOptions): Promise<Activity> {
  const result = await supabase
    .from('activities')
    .update(buildActivityPayload(values))
    .eq('id', activityId)
    .eq('space_id', spaceId)
    .select(activityColumns)
    .single<Activity>();

  if (result.error) {
    throw toError(result.error, 'Unable to update this activity.');
  }

  return result.data;
}

export async function patchActivity(
  spaceId: string,
  activityId: string,
  patch: Partial<
    Pick<Activity, 'is_favorite' | 'status' | 'planned_for'>
  >,
): Promise<Activity> {
  const result = await supabase
    .from('activities')
    .update(patch)
    .eq('id', activityId)
    .eq('space_id', spaceId)
    .select(activityColumns)
    .single<Activity>();

  if (result.error) {
    throw toError(result.error, 'Unable to update this activity.');
  }

  return result.data;
}

export async function deleteActivity(
  spaceId: string,
  activityId: string,
): Promise<void> {
  const result = await supabase
    .from('activities')
    .delete()
    .eq('id', activityId)
    .eq('space_id', spaceId);

  if (result.error) {
    throw toError(result.error, 'Unable to delete this activity.');
  }
}
