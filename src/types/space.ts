export interface Profile {
  id: string;
  display_name: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Space {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type SpaceMemberRole = 'owner' | 'member';

export interface SpaceMember {
  space_id: string;
  user_id: string;
  role: SpaceMemberRole;
  joined_at: string;
}

export interface SpaceMemberWithProfile extends SpaceMember {
  profile: Profile;
}

export interface SpaceSummary extends Space {
  role: SpaceMemberRole;
  joined_at: string;
}

export interface SpaceDashboardCounts {
  activities: number;
  savedPlaces: number;
  recipes: number;
}

export interface SpaceWorkspace {
  activeSpace: Space;
  currentMember: SpaceMemberWithProfile;
  members: SpaceMemberWithProfile[];
  spaces: SpaceSummary[];
  counts: SpaceDashboardCounts;
}
