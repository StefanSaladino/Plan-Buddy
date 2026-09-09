PLAN BUDDY — SPACE SHARING / INVITES

The matching database migration has already been applied to the linked Plan Buddy
Supabase project and smoke-tested in a rollback-only transaction.

Remote migration:
20260909190308_space_invites_and_member_management

This overlay adds the same migration file locally plus:

- owner-only invite creation by email
- 7-day invite links
- copy invite link
- pending invite list
- revoke invite
- /invite/:token route
- sign-in / registration continuation for invite links
- invite continuation survives email-confirmation flow
- accept_space_invite integration
- automatic switch into newly joined space
- owner member removal
- member leave-space flow
- safe owner delete-space flow
- destructive confirmation dialogs
- refreshed Settings UI
- sharing/member icons and styling

APPLY:
Expand-Archive -Path C:\Users\Predator\Downloads\plan-buddy-space-sharing-overlay.zip -DestinationPath . -Force

DO NOT run db push for this migration: it is already applied remotely and the included
migration file matches the remote history.

VALIDATE:
npm run typecheck
npm run lint
npm run build

Then run:
npm run dev

Manual test:
1. Owner -> Settings -> Invite someone.
2. Enter a second email and Create invite.
3. Copy the generated link.
4. Open the link in a private/incognito browser.
5. Register/sign in using exactly the invited email.
6. Join space.
7. Confirm the shared space appears and can be switched.
8. From owner account, confirm the new member appears.
9. Test revoke with a fresh invite.
10. Test member leave or owner remove on disposable test membership.
