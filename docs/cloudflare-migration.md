# Cloudflare hosting migration

The website and its API functions can run together on Cloudflare Workers with Static Assets. Firebase remains the account and registration database. Stripe, Resend and the existing public domain remain connected to the same services.

Vercel remains live until the Cloudflare deployment passes verification and the domain is switched. Do not remove the Vercel project during preparation.

## Build and runtime

- Build: `npm ci` then `npm run build`.
- Deployment check: `npm run cf:check`.
- Deploy: `npx wrangler deploy` after Cloudflare account authorization.
- Worker configuration: `wrangler.jsonc`.
- Git repository: `bryanonyebuagu/itabees-talent-academy`, branch `main`.
- Set the Cloudflare build environment to Node.js 22 using `NODE_VERSION=22`.

The adapter preserves JSON requests, authorization headers, query parameters and raw Stripe webhook bytes. `/api/applications` continues using the assistance/application handler. Unknown API routes return JSON errors instead of the website HTML.

Firestore uses its REST transport only in Cloudflare. Vercel retains its existing transport. Customer data is not exported or duplicated by this migration.

## Build variables

Copy these existing public Firebase client settings into the Cloudflare build environment:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`

Do not put Firebase private keys, Stripe server keys, or email keys in any variable starting with `VITE_`.

## Worker secrets and settings

Transfer the existing production values into the Worker settings. Use encrypted secrets for credentials:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_PUBLISHABLE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_LIVE_ENABLED`
- `RESEND_API_KEY`
- `SUPPORT_FROM_EMAIL`
- `SUPPORT_TO_EMAIL`
- `PUBLIC_SITE_URL`
- Existing `MAILCHIMP_API_KEY`, `MAILCHIMP_AUDIENCE_ID` and `MAILCHIMP_SERVER_PREFIX`, if configured.

Keep `PUBLIC_SITE_URL` set to the academy's existing public origin for the final deployment. Keep the Stripe webhook address at `/api/payments/webhook` on that origin. Its signing secret remains the same because the endpoint URL is unchanged.

## Verification before switching the domain

1. Run automated tests and the production build.
2. Check the Worker bundle and run its local runtime with Firebase REST connectivity.
3. Check `/api/health` on the Cloudflare preview address.
4. Verify public program pages, login, deep links, application validation and protected admin/billing routes.
5. Verify pricing can be read from Firebase on the Cloudflare preview.
6. Verify the payment and email credentials are connected. Do not charge a real card without the parent's explicit payment action.
7. Check that every required production setting exists before routing public traffic to Cloudflare.

## Domain cutover

Before changing nameservers, preserve and compare all existing DNS records, including email delivery and verification records. Add both the apex domain and `www` as appropriate for the final Cloudflare setup. Do not remove working email records or replace the Stripe webhook configuration just to change hosting.

Switch traffic only after the new deployment is ready. Verify HTTPS, public pages, authenticated APIs and webhook delivery on the original public domain. Retain Vercel for rollback until these checks pass. Account verification, new access approvals, domain-owner verification and a real card payment may require the account owner.
