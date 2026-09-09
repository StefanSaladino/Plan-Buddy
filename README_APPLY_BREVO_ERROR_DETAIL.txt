PLAN BUDDY — BREVO ERROR DETAIL FIX

The live send-space-invite Edge Function is already deployed as version 7.

This patch:
- surfaces Brevo's real API rejection message in the Plan Buddy UI
- keeps the local Edge Function source synced to the deployed version
- does not change the invite database schema

Apply:
Expand-Archive -Path C:\Users\Predator\Downloads\plan-buddy-brevo-error-detail-fix.zip -DestinationPath . -Force

Then:
npm run typecheck
npm run lint
npm run build

Do NOT run supabase db push.

After applying, use the existing pending invite's mail/resend button or create a
fresh invite. The warning should now show the actual Brevo error text.
