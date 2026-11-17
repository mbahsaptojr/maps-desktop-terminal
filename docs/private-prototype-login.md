# Private MAPS prototype access

The existing login layout and inline User ID transition are retained. Selecting the QR opens the User ID and password form. The account hint and autofill button are removed. Only a server-verified User ID/password issues a session. User IDs are case-sensitive; configure the assigned user as `DEMO`.

## Local preview

Create an ignored `.env.local` file with `MAPS_LOGIN_USER`, `MAPS_LOGIN_PASSWORD`, and a random `MAPS_SESSION_SECRET` of at least 32 characters. The setup helper accepts the password through `MAPS_SETUP_PASSWORD` and generates the secret without printing it. Run `node tools/setup-local-auth.cjs`, then `node tools/serve.cjs`. Existing local configuration is never overwritten. Node 22+ is required.

## Existing Vercel project

Use only the project serving **https://maps-desktop.vercel.app**. Add the same three environment variables in that project's Vercel Settings for Production and, if used, Preview. Enter the agreed password there directly; do not put it in source files or public variables. Use a fresh secret for Vercel rather than sharing a local test secret. Deploy the new commit after setting the variables. No new project, domain, or automatic deployment rule is created by this change. Earlier deployments are unaffected and must not be treated as protected by this code until the new version is active.

`vercel.json` points all requests at `proxy.js` before cache. The server policy allows only login presentation assets publicly. It rewrites unauthenticated document requests to a public login shell and denies direct access to app code/data. Login APIs require a same-origin JSON POST. A signed HttpOnly/SameSite cookie lasts eight hours and is Secure on HTTPS. Auth responses and protected resources are marked no-store. Missing password/secret fails closed. Logout clears the cookie. Client sessionStorage flags cannot grant access.

`node tools/build.cjs`, `node verify-auth.cjs`, and `node verify-user-id-login-e2e.cjs` validate build wiring, server policy and full browser flow. Feature tests use real server-issued cookies through `tools/auth-test-session.cjs`; no production test bypass exists. Attempt throttling is per server instance, not a shared distributed store. This is a shared-account prototype gate, not individual user/account management.
