PLAN BUDDY — INVITE EMAIL DELIVERY

Apply this on top of:
- space sharing overlay
- flexible lifecycle overlay
- Settings nullability fix

Already live remotely:
- migration 20260909192145_invite_email_delivery_tracking
- Edge Function send-space-invite version 2

DO NOT run supabase db push for this migration.
DO NOT redeploy the Edge Function unless its code is changed later.

This overlay:
- automatically attempts to email each newly created invite
- sends the raw invite code in every email
- includes a Join Space button when PLAN_BUDDY_APP_URL is configured
- keeps Copy Link / raw code as fallback if delivery fails
- adds a resend-email button to pending invites
- limits one invite to 5 successful sends
- requires at least 60 seconds between successful sends
- verifies the caller is an owner before server-side delivery
- never exposes the email-provider API key to the browser
- supports VITE_PUBLIC_APP_URL so local development can generate production links

ONE-TIME EMAIL PROVIDER SETUP

The deployed function uses Resend. To send to arbitrary invited users, verify a
domain you control in Resend and create an API key.

Then set these Supabase Edge Function secrets:

RESEND_API_KEY=re_...
PLAN_BUDDY_FROM_EMAIL=Plan Buddy <invites@YOUR_VERIFIED_DOMAIN>

Optional until Netlify is live:
PLAN_BUDDY_APP_URL=https://YOUR-PLAN-BUDDY-SITE.netlify.app

If PLAN_BUDDY_APP_URL is not set, email still works and contains the raw invite
code; it simply omits the one-tap Join Space button.

Supabase CLI example:

npx supabase secrets set RESEND_API_KEY="re_..." PLAN_BUDDY_FROM_EMAIL="Plan Buddy <invites@YOURDOMAIN.com>" --project-ref raiwphqrbbyixtokixdf

After deployment:

npx supabase secrets set PLAN_BUDDY_APP_URL="https://YOUR-SITE.netlify.app" --project-ref raiwphqrbbyixtokixdf

You do not need to redeploy the function after changing secrets.

OPTIONAL FRONTEND OVERRIDE

In .env.local after the production URL exists:

VITE_PUBLIC_APP_URL=https://YOUR-SITE.netlify.app

This makes Copy Link use the production origin even while npm run dev is running
on localhost.

VALIDATE

npm run typecheck
npm run lint
npm run build

Until Resend secrets are configured, creating an invite should still succeed and
show a warning that email delivery failed/not configured. Copy Link and invite code
remain usable.
