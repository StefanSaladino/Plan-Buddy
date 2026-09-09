PLAN BUDDY — FLEXIBLE SPACE LIFECYCLE FIX

This patch is designed to be extracted ON TOP OF the previously extracted
plan-buddy-space-sharing-overlay. Do not undo the earlier sharing overlay.

The matching database migration is already live remotely:

20260909191045_flexible_space_lifecycle

Changes:

- registration no longer forces first-space creation
- zero spaces is a valid long-term account state
- zero-space welcome screen has equal Create and Join options
- join by full invite URL or raw invite token
- existing users can join additional spaces from Settings
- regular members can leave a space
- shared spaces cannot be deleted while other members remain
- owners with other members can choose a new owner and Transfer & Leave
- delete-space becomes available only when the current owner is the final member
- after leave/delete, another membership becomes active automatically
- if no memberships remain, the user returns to the zero-space screen
- zero-space users can sign out normally

APPLY:
Expand-Archive -Path C:\Users\Predator\Downloads\plan-buddy-flexible-space-lifecycle-fix.zip -DestinationPath . -Force

DO NOT run supabase db push. Both sharing migrations are already applied remotely.

VALIDATE:
npm run typecheck
npm run lint
npm run build

MANUAL CHECKS:
1. Register a fresh test account with no invite.
   Expected: zero-space screen; nothing is auto-created.
2. Create a space.
3. Fresh zero-space account: paste an invite link/code and join directly.
4. Existing member: Settings -> Join another space.
5. Regular member: Leave space.
6. Owner with 2+ members: no Delete button; choose new owner and Transfer & Leave.
7. Owner as only member: Delete space is available.
8. Delete/leave the user's final space.
   Expected: return to zero-space screen, account remains valid.
