# Plan Buddy

A mobile-first, installable React application for activities, saved places and recipes in personal or shared spaces.

## Architecture at a glance

- Accounts can belong to zero, one or multiple spaces. PostgreSQL Row Level Security (RLS) enforces membership-scoped data access.
- Database RPCs own membership changes and ownership transfer.
- Expiring, email-bound invitations support link/code sharing and server-side mail delivery.
- The optional map resolves filtered results on demand; user location is opt-in and not persisted.
- The PWA caches static shell resources, not authenticated API responses.

## Local setup

React 19, TypeScript, Vite, React Router, Supabase, Google Maps and Netlify. Use Node.js 22.12+ and npm.

```sh
npm ci
cp env.example .env.local
npm run dev
```

On PowerShell use `Copy-Item env.example .env.local`. Configure browser-safe values using [env.example](env.example). Never put service-role or mail-provider keys in frontend configuration. Authenticated flows require an isolated Supabase project with reconciled migration history.

## Validation

```sh
npm run typecheck
npm run lint
npm run build
```

These are the declared static/build gates; no automated unit or E2E script is currently declared. See [manual acceptance](docs/VALIDATION.md).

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
