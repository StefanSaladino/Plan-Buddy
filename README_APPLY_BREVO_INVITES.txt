PLAN BUDDY — BREVO INVITE EMAIL

Already live remotely:
- migration 20260909192145_invite_email_delivery_tracking
- Edge Function send-space-invite version 6
- Brevo transactional email sender
- verified sender: Plan Buddy <planbuddy@outlook.com>

Required Supabase secret:
BREVO_API_KEY

This overlay keeps the existing invite security/lifecycle logic and replaces
Outlook SMTP with Brevo's transactional email API.

DO NOT put BREVO_API_KEY into .env.local, React code, GitHub, or Netlify.
DO NOT run supabase db push for the included invite tracking migration.
DO NOT redeploy the function unless its code changes later.

PLAN_BUDDY_APP_URL is optional until the Netlify site exists.
Without it, invite emails still contain the raw invite code.
After deployment, set PLAN_BUDDY_APP_URL to the production HTTPS origin and
emails will also contain a one-tap Join Space button.

Optional frontend value after deployment:
VITE_PUBLIC_APP_URL=https://YOUR-SITE.netlify.app

VALIDATE:
npm run typecheck
npm run lint
npm run build

TEST:
1. Sign into Plan Buddy as a space owner.
2. Settings -> Invite someone.
3. Enter an email you can check.
4. Click Create & send invite.
5. Confirm the mailbox receives an email from:
   Plan Buddy <planbuddy@outlook.com>
6. Confirm the raw invite code is present.
7. Paste the code into Join a space and complete the join.

If Brevo delivery fails, the invite remains created and the UI keeps the
copy-link/code fallback.
