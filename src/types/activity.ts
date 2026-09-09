export type ActivityStatus = 'saved' | 'planned' | 'done';

export type ActivityCategory =
  | 'indoor'
  | 'outdoor'
  | 'food'
  | 'entertainment'
  | 'travel'
  | 'sports'
  | 'other';

export type ActivityFilter =
  | 'all'
  | ActivityStatus
  | 'favorites'
  | ActivityCategory;

export interface Activity {
  id: string;
  space_id: string;
  created_by: string;
  title: string;
  category: ActivityCategory;
  location: string | null;
  website_url: string | null;
  description: string | null;
  status: ActivityStatus;
  planned_for: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityValues {
  title: string;
  category: ActivityCategory;
  location: string;
  websiteUrl: string;
  description: string;
  status: ActivityStatus;
  plannedFor: string;
  isFavorite: boolean;
}

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  indoor: 'Indoor',
  outdoor: 'Outdoor',
  food: 'Food',
  entertainment: 'Entertainment',
  travel: 'Travel',
  sports: 'Sports',
  other: 'Other',
};
