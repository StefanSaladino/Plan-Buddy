# Plan Buddy Architecture

## Product model

Plan Buddy is space-based rather than account-pair-based.

A space can contain one member or multiple members. A user may belong to multiple
spaces, and a registered account may also belong to **zero spaces**.

Zero spaces is a valid account state. Registration does not automatically create a
space.

## Account states

```text
Account
├── 0 spaces → create a space or join with an invite
├── 1 space  → open that space
└── 2+ spaces → open the last active space and allow switching
```

## Core tables

- `profiles`
- `spaces`
- `space_members`
- `space_invites`
- `activities`
- `places`
- `recipes`

## Active space

The frontend loads all memberships for the authenticated user and selects one active
space. The selected ID is cached locally under:

```text
plan-buddy:active-space-id
```

Database membership remains authoritative.

If the user leaves or deletes their active space, Plan Buddy selects another valid
membership when available. If none remain, the user returns to the zero-space screen.

## Invitations

Space owners create email-bound, expiring invitation tokens.

A user can join by:

- opening `/invite/:token`
- pasting the full invite link
- pasting the raw invite token

The accepting authenticated account must match the email address on the invite.

## Space lifecycle

### Regular member

A regular member may leave a space at any time.

### Owner with other members

The owner cannot delete a shared space while other members remain.

To leave, the owner chooses an existing member, transfers ownership to them, and
leaves in one atomic RPC.

### Last member

When the owner is the only remaining member, the space may be permanently deleted.

Deleting the space cascades its activities, places, recipes, memberships, and pending
invites.

## Authorization

Supabase Row Level Security is the access boundary.

A signed-in user may read or mutate activities, places, and recipes only when they are
a member of the associated space.

Authenticated SECURITY DEFINER RPCs are intentional narrow entry points for:

- creating a space
- accepting an invite
- creating/revoking invites
- removing a member
- leaving a space
- transferring ownership and leaving
- deleting a final-member space

Internal RLS helper functions live outside the API-exposed public schema.

## Maps privacy

Saved places do not persist Google latitude/longitude values.

When the map is opened, Plan Buddy resolves the currently visible saved places through
Google Places and caches only the Google Place ID locally. User geolocation is
requested only after the user chooses the current-location control and is never stored
in the database.

## PWA

The service worker caches only same-origin application-shell/static requests. Supabase
and Google requests remain network-only.
