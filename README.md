# Plan Buddy

Plan Buddy is a mobile-first React PWA for organizing activities, saved places, recipes, and shared plans inside flexible spaces.

A user can register, create one or more spaces, use a space alone, and later share a space with other people. Supabase Row Level Security keeps every space isolated.

## Current product

- email/password registration and sign-in
- optional Supabase email confirmation
- one-user and multi-user-ready spaces
- multiple spaces per user
- activities with Saved / Planned / Done states
- activity categories, favourites, locations, websites, details, and planned dates
- saved places with filters, favourites, visited state, website links, and Google Maps
- lazy-loaded filtered Google Maps view
- saved recipes
- installable PWA shell
- responsive mobile-first UI
- Supabase Auth + PostgreSQL + RLS
- Netlify-ready deployment

## Stack

- React 19
- TypeScript
- Vite
- Supabase
- Google Maps JavaScript API + Places API
- Netlify

## Local setup

```powershell
npm install
Copy-Item env.example .env.local
npm run dev
```

Fill `.env.local` with browser-safe values:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_GOOGLE_MAPS_API_KEY=YOUR_BROWSER_RESTRICTED_GOOGLE_MAPS_API_KEY
VITE_GOOGLE_MAPS_MAP_ID=YOUR_GOOGLE_MAPS_MAP_ID
```

Never expose the Supabase service-role key in this frontend.

## Database

Plan Buddy uses versioned migrations under:

```text
supabase/migrations/
```

The active tenancy model is:

```text
auth.users
   ↓
profiles
   ↓
space_members
   ↓
spaces
   ├── activities
   ├── places
   └── recipes
```

A user may belong to multiple spaces. RLS grants access only when the authenticated user has a matching `space_members` row.

## Validation

Run the full gate before every checkpoint:

```powershell
npm run typecheck
npm run lint
npm run build
```

## Project structure

```text
src/
  app/              route definitions
  components/
    activities/
    auth/
    layout/
    places/
    pwa/
    space/
    ui/
  contexts/
  hooks/
  lib/
  pages/
  pwa/
  services/
  styles/
  types/

supabase/
  migrations/

docs/
  ARCHITECTURE.md
  DEPLOYMENT.md
  GOOGLE_MAPS_FILTERED_PLACES.md
```

## Product routes

```text
/             Home
/activities   Activities
/places       Places
/recipes      Recipes
/settings     Spaces and settings
/login        Sign in / registration
```
