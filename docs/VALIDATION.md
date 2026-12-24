# Validation

Run `npm ci`, `npm run typecheck`, `npm run lint` and `npm run build`. These gates do not exercise hosted policies or actual delivery.

## Manual release acceptance

| Area | Expected behavior |
| --- | --- |
| Authentication | Sign-in/out, confirmation if enabled, direct protected URL |
| Spaces | Zero-space account can create/join; switch between valid memberships |
| Authorization | Non-member cannot read or mutate another space's records |
| CRUD | Activities, places and recipes operate within the active space |
| Invitation | Valid email-bound invite accepts; wrong account/expired/revoked/used token fails |
| Delivery | Owner can send/resend; non-owner denied; failed delivery preserves code/link |
| Lifecycle | Member leaves; owner transfers; final owner deletes; valid next/zero-space state |
| Maps | Filtered results only, unmatched fallback, explicit location permission |
| PWA | Static shell and honest offline states; install and safe areas |
| Accessibility | 320 px, representative desktop/mobile, keyboard and dialog focus |

Use synthetic data in a disposable environment. Record revision, environment, browser, actual result and outstanding issues.
