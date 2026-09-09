# Filtered Places Map

Plan Buddy's Places map renders exactly the places visible under the current search, location, and category filters.

## Behaviour

- Google Maps loads only after the user chooses **View X on map**.
- Saved places do not store Google latitude/longitude coordinates.
- The resolver uses Places text search and conservative identity matching.
- Only Google Place IDs are cached locally.
- Cached IDs are invalidated when the saved place identity changes.
- Advanced Markers are used for mapped results.
- Unmatched places remain visible in the map sheet as fallbacks.
- Current location is user-triggered through the browser Geolocation API.
- User coordinates are not persisted.

## Local cache

```text
plan-buddy:google-place-id:<saved-place-id>
```

The cache stores:

- Google Place ID
- an identity fingerprint derived from the saved name/address/location/maps link

## Environment

```text
VITE_GOOGLE_MAPS_API_KEY
VITE_GOOGLE_MAPS_MAP_ID
```

Restrict the browser key by HTTP referrer and required APIs.
