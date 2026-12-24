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
VITE_PUBLIC_APP_URL  # optional canonical origin
```

## Supabase Auth

Before production registration is used, set the final Netlify origin as the Auth Site URL and add any required redirect URLs.

Keep email confirmation enabled unless the product intentionally changes that policy.

## Google Maps

Use a browser-restricted key in the authorized Google Cloud project.

For the Plan Buddy production hostname, add both forms to the key's website restrictions:

```text
https://YOUR-SITE.netlify.app
https://YOUR-SITE.netlify.app/*
```

Allow only intended application and development origins. Preserve other approved restrictions if the key is shared.

Required APIs:

- Maps JavaScript API
- Places API
- Places API (New)

## Database and email delivery

Compare the target migration history with the versioned migrations. Never replay applied migrations or run db push against production incidentally. Configure [invitation delivery](INVITE-DELIVERY.md) independently of browser variables.

## Release gate

Run [validation](VALIDATION.md) and promote only the reviewed revision.
