PLAN BUDDY — OUTLOOK SMTP INVITE EMAIL

This overlay can be applied on top of the current sharing/lifecycle fixes.
It also contains the invite-email frontend files, so it is safe if the earlier
invite-email overlay was not extracted yet.

Already live remotely:
- migration 20260909192145_invite_email_delivery_tracking
- Edge Function send-space-invite version 4
- sender implementation: SMTP via Nodemailer
- Outlook SMTP secrets are expected in Supabase

Configured secret names:
SMTP_HOSTNAME
SMTP_PORT
SMTP_USERNAME
SMTP_PASSWORD
SMTP_FROM

For the current account the intended SMTP endpoint is:
smtp-mail.outlook.com:587 with STARTTLS

DO NOT put SMTP_PASSWORD into .env.local, GitHub, React code, or Netlify.
DO NOT run supabase db push for the included 20260909192145 migration.
DO NOT redeploy the Edge Function unless its code changes later.

PLAN_BUDDY_APP_URL is optional until the Netlify site exists.
Without it, invitation emails still contain the raw invite code.
After deployment, set PLAN_BUDDY_APP_URL to the production HTTPS origin to
include a one-tap Join Space link in the email.

Optional frontend value after deployment:
VITE_PUBLIC_APP_URL=https://YOUR-SITE.netlify.app

VALIDATE:
npm run typecheck
npm run lint
npm run build

TEST:
1. Sign into Plan Buddy as a space owner.
2. Settings -> Invite someone.
3. Enter an email address.
4. Create & send invite.
5. Confirm the invited mailbox receives an email from planbuddy@outlook.com.
6. Before production URL setup, confirm the raw invite code is present.
7. Paste that code into Join a space and complete the join.

If Outlook SMTP rejects authentication, the invite remains created and the UI
shows the fallback link/code; no invite data is lost.
