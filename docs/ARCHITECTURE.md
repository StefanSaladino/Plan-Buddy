# Plan Buddy Architecture

## Product model

Plan Buddy is space-based rather than account-pair-based.

A space can contain one member or multiple members. A user may belong to multiple spaces.

## Core tables

- `profiles`
- `spaces`
- `space_members`
- `space_invites`
- `activities`
- `places`
- `recipes`

## Active space

The frontend loads all memberships for the authenticated user and selects one active space. The selected ID is cached locally under:

```text
plan-buddy:active-space-id
```

Database membership remains authoritative.

## Authorization

Supabase Row Level Security is the access boundary.

A signed-in user may read or mutate activities, places, and recipes only when they are a member of the associated space.

`create_space` and `accept_space_invite` are intentional authenticated RPC entry points.

Internal RLS helper functions live outside the API-exposed public schema.

## Maps privacy

Saved places do not persist Google latitude/longitude values.

When the map is opened, Plan Buddy resolves the currently visible saved places through Google Places and caches only the Google Place ID locally. User geolocation is requested only after the user chooses the current-location control and is never stored in the database.

## PWA

The service worker caches only same-origin application-shell/static requests. Supabase and Google requests remain network-only.
