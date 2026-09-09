import { normalizeExternalUrl, normalizeGoogleMapsUrl } from '../lib/placeLinks';
import { inferLocationFromAddress } from '../lib/placeLocation';
import { supabase } from '../lib/supabase';
import type { Place, PlaceValues } from '../types/place';

interface CreatePlaceOptions {
  spaceId: string;
  currentUserId: string;
  values: PlaceValues;
}

interface UpdatePlaceOptions {
  spaceId: string;
  placeId: string;
  values: PlaceValues;
}

const placeColumns =
  'id, space_id, created_by, name, category, location, address, website_url, maps_url, notes, visited, is_favorite, created_at, updated_at';

function toError(error: unknown, fallbackMessage: string): Error {
  if (error instanceof Error) return error;
  return new Error(fallbackMessage);
}

function buildPlacePayload(values: PlaceValues) {
  const location =
    values.location.trim() || inferLocationFromAddress(values.address);

  return {
    name: values.name.trim(),
    category: values.category,
    location,
    address: values.address.trim() || null,
    website_url: normalizeExternalUrl(values.websiteUrl),
    maps_url: normalizeGoogleMapsUrl(values.mapsUrl),
    notes: values.notes.trim() || null,
    visited: values.visited,
    is_favorite: values.isFavorite,
  };
}

export async function listPlaces(spaceId: string): Promise<Place[]> {
  const result = await supabase
    .from('places')
    .select(placeColumns)
    .eq('space_id', spaceId)
    .order('is_favorite', { ascending: false })
    .order('visited', { ascending: true })
    .order('updated_at', { ascending: false })
    .returns<Place[]>();

  if (result.error) {
    throw toError(result.error, 'Unable to load your saved places.');
  }

  return result.data;
}

export async function createPlace({
  spaceId,
  currentUserId,
  values,
}: CreatePlaceOptions): Promise<Place> {
  const result = await supabase
    .from('places')
    .insert({
      space_id: spaceId,
      created_by: currentUserId,
      ...buildPlacePayload(values),
    })
    .select(placeColumns)
    .single<Place>();

  if (result.error) {
    throw toError(result.error, 'Unable to save this place.');
  }

  return result.data;
}

export async function updatePlace({
  spaceId,
  placeId,
  values,
}: UpdatePlaceOptions): Promise<Place> {
  const result = await supabase
    .from('places')
    .update(buildPlacePayload(values))
    .eq('id', placeId)
    .eq('space_id', spaceId)
    .select(placeColumns)
    .single<Place>();

  if (result.error) {
    throw toError(result.error, 'Unable to update this place.');
  }

  return result.data;
}

export async function patchPlace(
  spaceId: string,
  placeId: string,
  patch: Partial<Pick<Place, 'is_favorite' | 'visited'>>,
): Promise<Place> {
  const result = await supabase
    .from('places')
    .update(patch)
    .eq('id', placeId)
    .eq('space_id', spaceId)
    .select(placeColumns)
    .single<Place>();

  if (result.error) {
    throw toError(result.error, 'Unable to update this place.');
  }

  return result.data;
}

export async function deletePlace(spaceId: string, placeId: string): Promise<void> {
  const result = await supabase
    .from('places')
    .delete()
    .eq('id', placeId)
    .eq('space_id', spaceId);

  if (result.error) {
    throw toError(result.error, 'Unable to delete this place.');
  }
}
