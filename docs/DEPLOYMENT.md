# Plan Buddy Deployment

## Netlify

Build command:

```text
npm run build
```

Publish directory:

```text
dist
```

Required production environment variables:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
VITE_GOOGLE_MAPS_API_KEY
VITE_GOOGLE_MAPS_MAP_ID
```

## Supabase Auth

Before production registration is used, set the final Netlify origin as the Auth Site URL and add any required redirect URLs.

Keep email confirmation enabled unless the product intentionally changes that policy.

## Google Maps

The browser key is shared with the existing Google Cloud project.

For the Plan Buddy production hostname, add both forms to the key's website restrictions:

```text
https://YOUR-SITE.netlify.app
https://YOUR-SITE.netlify.app/*
```

Keep the existing Together origin and local development origins if they are still in use.

Required APIs:

- Maps JavaScript API
- Places API
- Places API (New)

## Release gate

```powershell
npm run typecheck
npm run lint
npm run build
```

Then test:

- registration
- sign in/out
- first-space onboarding
- space switching
- Activities CRUD
- Places CRUD
- filtered Google map
- current location permission
- Recipes CRUD
- install prompt / Add to Home Screen
- iPhone safe-area layout
