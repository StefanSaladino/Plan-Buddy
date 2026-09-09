export interface Recipe {
  id: string;
  space_id: string;
  name: string;
  source_url: string | null;
  notes: string | null;
  date_tried: string | null;
  is_favorite: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface RecipeValues {
  name: string;
  dateTried: string;
}
