import { supabase } from '../lib/supabase';
import type {
  Profile,
  Space,
  SpaceDashboardCounts,
  SpaceMember,
  SpaceMemberWithProfile,
  SpaceSummary,
  SpaceWorkspace,
} from '../types/space';

function toError(error: unknown, fallbackMessage: string): Error {
  if (error instanceof Error) return error;
  return new Error(fallbackMessage);
}

async function loadDashboardCounts(spaceId: string): Promise<SpaceDashboardCounts> {
  const [activitiesResult, placesResult, recipesResult] = await Promise.all([
    supabase
      .from('activities')
      .select('*', { count: 'exact', head: true })
      .eq('space_id', spaceId),
    supabase
      .from('places')
      .select('*', { count: 'exact', head: true })
      .eq('space_id', spaceId),
    supabase
      .from('recipes')
      .select('*', { count: 'exact', head: true })
      .eq('space_id', spaceId),
  ]);

  const firstError =
    activitiesResult.error ?? placesResult.error ?? recipesResult.error;

  if (firstError) {
    throw toError(firstError, 'Unable to load this space summary.');
  }

  return {
    activities: activitiesResult.count ?? 0,
    savedPlaces: placesResult.count ?? 0,
    recipes: recipesResult.count ?? 0,
  };
}

/**
 * Loads the signed-in user's spaces and the currently active workspace.
 * A null result is valid and means the account has not created or joined a space yet.
 */
export async function loadSpaceWorkspace(
  currentUserId: string,
  preferredSpaceId: string | null,
): Promise<SpaceWorkspace | null> {
  const membershipResult = await supabase
    .from('space_members')
    .select('space_id, user_id, role, joined_at')
    .eq('user_id', currentUserId)
    .order('joined_at', { ascending: true })
    .returns<SpaceMember[]>();

  if (membershipResult.error) {
    throw toError(membershipResult.error, 'Unable to load your space memberships.');
  }

  const memberships = membershipResult.data;

  if (memberships.length === 0) {
    return null;
  }

  const spaceIds = memberships.map((membership) => membership.space_id);

  const spacesResult = await supabase
    .from('spaces')
    .select('id, name, created_by, created_at, updated_at')
    .in('id', spaceIds)
    .returns<Space[]>();

  if (spacesResult.error) {
    throw toError(spacesResult.error, 'Unable to load your spaces.');
  }

  const spacesById = new Map(spacesResult.data.map((space) => [space.id, space]));

  const summaries: SpaceSummary[] = memberships.map((membership) => {
    const space = spacesById.get(membership.space_id);

    if (!space) {
      throw new Error('A space membership points to a missing space.');
    }

    return {
      ...space,
      role: membership.role,
      joined_at: membership.joined_at,
    };
  });

  const selectedSummary =
    summaries.find((space) => space.id === preferredSpaceId) ?? summaries[0];

  if (!selectedSummary) {
    return null;
  }

  const activeSpace: Space = {
    id: selectedSummary.id,
    name: selectedSummary.name,
    created_by: selectedSummary.created_by,
    created_at: selectedSummary.created_at,
    updated_at: selectedSummary.updated_at,
  };

  const [membersResult, counts] = await Promise.all([
    supabase
      .from('space_members')
      .select('space_id, user_id, role, joined_at')
      .eq('space_id', activeSpace.id)
      .order('joined_at', { ascending: true })
      .returns<SpaceMember[]>(),
    loadDashboardCounts(activeSpace.id),
  ]);

  if (membersResult.error) {
    throw toError(membersResult.error, 'Unable to load the members of this space.');
  }

  const memberIds = membersResult.data.map((member) => member.user_id);

  const profilesResult = await supabase
    .from('profiles')
    .select(
      'id, display_name, first_name, last_name, avatar_url, created_at, updated_at',
    )
    .in('id', memberIds)
    .returns<Profile[]>();

  if (profilesResult.error) {
    throw toError(profilesResult.error, 'Unable to load member profiles.');
  }

  const profilesById = new Map(
    profilesResult.data.map((profile) => [profile.id, profile]),
  );

  const members: SpaceMemberWithProfile[] = membersResult.data.map((member) => {
    const profile = profilesById.get(member.user_id);

    if (!profile) {
      throw new Error('A space member is missing a profile record.');
    }

    return {
      ...member,
      profile,
    };
  });

  const currentMember = members.find((member) => member.user_id === currentUserId);

  if (!currentMember) {
    throw new Error('Unable to identify your membership in this space.');
  }

  return {
    activeSpace,
    currentMember,
    members,
    spaces: summaries,
    counts,
  };
}

export async function createSpace(spaceName: string): Promise<string> {
  const safeName = spaceName.trim();

  if (!safeName) {
    throw new Error('Space name is required.');
  }

  const result = await supabase.rpc('create_space', {
    space_name: safeName,
  });

  if (result.error) {
    throw toError(result.error, 'Unable to create this space.');
  }

  if (typeof result.data !== 'string') {
    throw new Error('Supabase did not return the new space ID.');
  }

  return result.data;
}
