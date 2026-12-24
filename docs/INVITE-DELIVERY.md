# Invitation delivery

The database creates an authenticated, email-bound, expiring invitation. Acceptance is separate from delivery. The [send-space-invite Edge Function](../supabase/functions/send-space-invite/index.ts) sends via Brevo, checks current owner membership, invitation eligibility and expiry, then records successful delivery.

The function checks five recorded successful sends and a 60-second interval from the last recorded send. These application-level checks are not a guarantee of atomic concurrent rate limiting. Failed mail does not undo invitation creation; link/code sharing remains available.

| Name | Boundary |
| --- | --- |
| `PLAN_BUDDY_BREVO_API_KEY` | Edge Function secret |
| `PLAN_BUDDY_APP_URL` | Optional canonical HTTPS origin for email links |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Function environment |
| `VITE_PUBLIC_APP_URL` | Optional public origin for frontend links |

Configure an authorized sender and verify the target function deployment before testing. Never expose provider/service-role credentials to browser configuration or commit real invite tokens. Test with isolated accounts and approved mailboxes. See [validation](VALIDATION.md).
