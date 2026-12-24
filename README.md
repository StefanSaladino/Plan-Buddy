# Plan Buddy

A mobile-first, installable PWA for organizing activities, saved places and recipes in spaces that people can use alone or share. Supabase Row Level Security keeps every space isolated.

[Architecture](docs/ARCHITECTURE.md) · [Documentation](docs/README.md)

## What it does

- **Spaces:** an account can belong to no spaces, one or several, and switch between them. A space works for one person or a group.
- **Activities:** saved, planned and done states, with categories, favourites, locations, websites and planned dates.
- **Places:** saved places with filters, favourites and a visited state, plus a filtered Google Maps view that loads only when opened.
- **Recipes:** saved recipes kept with the rest of the space.
- **Sharing:** owners invite people by link, code or email. Invitations are tied to an email address and expire.
- **Installable app:** a PWA shell for the home screen, with honest offline messaging.

## How it's built

React 19 · TypeScript · Vite · React Router · Supabase (PostgreSQL, Auth, Row Level Security, RPCs, Edge Functions) · Google Maps JavaScript and Places APIs · Netlify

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

A user can read or change activities, places and recipes only when they have a matching `space_members` row. Membership changes go through a small set of database functions, and internal RLS helpers live outside the public API schema. See [Architecture](docs/ARCHITECTURE.md).

## Engineering challenges

- **Isolation as the default.** Row Level Security, not the interface, decides what each account can see, so a non-member can't read or change another space's records.
- **Safe space lifecycles.** Members can leave at any time. An owner with other members transfers ownership and leaves in one atomic database call, and only the last member can delete a space, which removes its records and pending invites with it.
- **Invitations that can't be hijacked.** The accepting account must match the invited email address, and expired, revoked or used invitations fail. An Edge Function sends invite emails from the server and checks ownership, expiry and send limits. If the email fails, the link and code still work. See [invitation delivery](docs/INVITE-DELIVERY.md).
- **Maps with privacy in mind.** Saved places don't store coordinates. The map resolves visible places on demand and caches only the Google Place ID in the browser, and the user's location is requested only when they ask and is never stored. See [places map](docs/GOOGLE_MAPS_FILTERED_PLACES.md).

## Testing and security

- `npm run typecheck`, `npm run lint` and `npm run build` are the automated checks. There's no automated unit or end-to-end suite yet.
- A [manual acceptance checklist](docs/VALIDATION.md) covers authentication, authorization between spaces, invitations, lifecycles, maps, PWA behaviour and accessibility at 320 px.
- The service worker caches only the static app shell; Supabase and Google requests always go to the network.
- Service-role and email-provider keys stay out of the frontend.

## Project status

In active development. The most recent milestone completed sharing, invitations and the space lifecycle.

## Run it locally

Use Node.js 22.12+ and npm.

```sh
npm ci
cp env.example .env.local   # PowerShell: Copy-Item env.example .env.local
npm run dev
```

Fill `.env.local` with the browser-safe values listed in [env.example](env.example). Signed-in flows need an isolated Supabase project with the migrations in `supabase/migrations/` applied. See [Deployment](docs/DEPLOYMENT.md).

## Code navigation

| Path | Responsibility |
| --- | --- |
| [src/app/](src/app/) | Route composition and guards |
| [src/contexts/](src/contexts/) | Identity and active-space state |
| [src/pages/](src/pages/), [src/components/](src/components/) | Product UI |
| [src/services/](src/services/) | Feature queries and RPC adapters |
| [src/lib/](src/lib/) | Shared clients and configuration |
| [public/service-worker.js](public/service-worker.js) | Static shell cache policy |
| [supabase/migrations/](supabase/migrations/) | Schema and authorization |
| [supabase/functions/](supabase/functions/) | Trusted invite delivery |

[Architecture](docs/ARCHITECTURE.md) · [Deployment](docs/DEPLOYMENT.md) · [Documentation](docs/README.md) · [Contributing](CONTRIBUTING.md)
