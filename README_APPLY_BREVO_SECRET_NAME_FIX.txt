PLAN BUDDY — BREVO SECRET NAME FIX

The live send-space-invite Edge Function has already been redeployed as version 9.

It now reads:
PLAN_BUDDY_BREVO_API_KEY

instead of:
BREVO_API_KEY

No database changes are required.
Do NOT run supabase db push.

Apply:
Expand-Archive -Path C:\Users\Predator\Downloads\plan-buddy-brevo-secret-name-fix.zip -DestinationPath . -Force

Then:
npm run typecheck
npm run lint
npm run build

After that, retry the existing pending invite using the mail/resend icon.

If Brevo itself rejects the request, Plan Buddy will now show Brevo's actual
provider message in the UI.
