# Kule: web app

[![GitHub stars](https://img.shields.io/github/stars/onurkacmaz/kule-fe?style=flat)](https://github.com/onurkacmaz/kule-fe/stargazers)
[![License: AGPL-3.0](https://img.shields.io/github/license/onurkacmaz/kule-fe)](LICENSE)
[![Kule](https://kule.watch/api/status-badges/kule)](https://kule.watch/status/kule)

The web interface of [kule](https://github.com/onurkacmaz/kule): the public landing,
features and pricing pages, and the app itself: monitors, incidents, public status pages, team and billing
settings. It is a Next.js app that talks to the Kule API.

- English and Turkish, chosen from the browser and switchable anywhere.
- Light and dark themes, phone to desktop.
- The API token never reaches the browser: it lives in an `httpOnly` cookie and requests go through this
  app's server.

## Run it locally

You need Node.js 22 and a running Kule API.

1. Start the API. In its `.env`, set `FRONTEND_URL=http://localhost:3000` so the links in its e-mails
   (invitations, password resets, e-mail verification, billing) open this app.
2. Install and start this app:

   ```bash
   cp .env.example .env.local   # BACKEND_URL points at the API, NEXT_PUBLIC_APP_NAME names the product
   npm ci
   npm run dev
   ```

3. Open http://localhost:3000 and create an account. Every new account gets an organization on the Free plan
   (on the Self-hosted plan when the API runs with `KULE_SELF_HOSTED=true`).

## Scripts

| Command                       | What it does                                |
| ----------------------------- | ------------------------------------------- |
| `npm run dev`                 | Development server on port 3000             |
| `npm run build` / `npm start` | Production build and server                 |
| `npm run lint`                | ESLint                                      |
| `npm run typecheck`           | Generates route types, then runs TypeScript |
| `npm test`                    | Unit tests (Vitest)                         |
| `npm run format`              | Prettier, with Tailwind class sorting       |

CI runs lint, typecheck, format check, tests and the build on every push.

## How it works

**Sessions.** `/api/auth/*` route handlers sign in against the API and keep its token in the `um_session`
cookie (`httpOnly`, `SameSite=Lax`, `Secure` in production). A pending two-factor challenge is kept the
same way for five minutes. `src/proxy.ts` sends signed-out visitors to the login page and signed-in ones
away from it.

**API calls.** The browser calls `/api/backend/<path>`, which forwards to `BACKEND_URL/api/v1/<path>`
with the token, the organization (`X-Organization-Id`), the language, and the person's browser and address
for the audit log. Server components call the API directly with `backend()` from `src/lib/api/server.ts`.
Data on the client is fetched with TanStack Query; query keys include the organization, so switching
organizations never shows another tenant's data.

**Organizations and permissions.** The current organization is kept in the `um_org` cookie. The session
(`src/lib/session.ts`) loads the user, their organizations, their role and its permissions; screens hide
what the role cannot do, and the API enforces it either way.

**Marketing pages.** `/`, `/features` and `/pricing` are public. The pricing table reads the plan catalogue
from the API's anonymous `/plans` endpoint on the server, so it always matches the real plans; when the API
is unreachable the pages still render, with a note in place of the prices. Signed-in visitors of `/` go
straight to the dashboard.

**Public status pages.** `/status/<slug>` renders on the server from the anonymous API endpoint on every
request (the API caches it and forgets it when a monitor changes, so outages show at once), and refreshes itself
every minute while open. Each incident shows its title and the updates the team posted on it from the incident
page (investigating, identified, monitoring, resolved), newest first.

**Feature flags.** Flags come from [Togul](https://togul.io) and are evaluated on this app's server, so
`TOGUL_API_KEY` never reaches the browser. Each flag is declared with its default in `src/lib/flags.ts`. The
app, auth and marketing layouts evaluate them all (in the app with `user_id` and `organization_id`, and the
`locale` everywhere, for targeting) and hand them down: client components read one with
`useFlag("key")`, server components with `(await getFlags(userId, organizationId))["key"]` from
`src/lib/flags-server.ts`. Results are cached for 30 seconds. A flag that is off, missing, of another type or
cannot be evaluated within 1.5 seconds keeps its default, and without `TOGUL_API_KEY` every flag does.

**Translations.** Messages are in `messages/en.json` and `messages/tr.json`, typed through
`src/global.d.ts`. A test checks that both files have the same keys and the same ICU arguments. The
language comes from the `NEXT_LOCALE` cookie or the browser; times are shown in the browser's time zone.
The API gets the same language in `Accept-Language` and answers in it, so its messages are shown as they
come. Changing the language while signed in also saves it on the account (e-mails follow it), and signing
in on a new browser picks up the saved one.

## Project layout

```
messages/             translations
src/app/(marketing)/  landing, features and pricing pages
src/app/(auth)/       sign-in, sign-up, password reset, invitations, onboarding
src/app/(app)/        the signed-in app: dashboard, monitors, incidents, status pages, settings
src/app/status/       public status pages
src/app/custom-domain/ status pages on customers' own domains (reached through the proxy only)
src/app/api/          session and API proxy route handlers
src/components/ui/    shadcn/ui components
src/components/       feature components, one folder per area
src/lib/              API client, session, queries and helpers
```

## Deployment

The app runs on Laravel Cloud. After every push to `main`, the `deploy` job of the CI workflow calls the
environment's deploy hook once lint, typecheck, tests and the build passed; a red check deploys nothing.

1. In Laravel Cloud, copy the environment's deploy hook URL and turn off push-to-deploy, so a push is not
   deployed twice (and not before CI).
2. Add the URL as the `LARAVEL_CLOUD_DEPLOY_HOOK` repository secret. Without it the job fails, so a missed
   deployment shows.
3. Set `BACKEND_URL` to the API's address, `TOGUL_API_KEY` and `TOGUL_ENVIRONMENT` (`production`) for the
   feature flags, and `NEXT_PUBLIC_APP_NAME` to the product name (the same as the
   API's `APP_NAME`). The name is read at build time, so changing it needs a new build. Build with `npm ci && npm run build`, start with `npm run start`.
4. Set `APP_HOSTS` to the hosts the app answers on (e.g. `kule.watch,www.kule.watch` and the environment's
   `*.laravel.cloud` host). Requests for any other host are customers' custom domains: `src/proxy.ts` serves
   their status page on `/` and answers 404 for everything else, so no sign-in form or app page appears under a
   domain we do not control. The API adds the domains to this environment (see its `docs/UPTIME.md`).

## Notes for the API

- Set `TRUSTED_PROXIES` on the API to the address of this app's server, so the `X-Forwarded-For` it sends
  becomes the request IP in sign-in records and the audit log.

## Self-hosting, issues and license

To run Kule on your own server, follow [docs/SELF_HOSTING.md](https://github.com/onurkacmaz/kule/blob/main/docs/SELF_HOSTING.md)
in the main repository; it uses the published image of this app. With `KULE_SELF_HOSTED=true` the app hides the
marketing site, plans and billing.

Report bugs and ideas in [onurkacmaz/kule](https://github.com/onurkacmaz/kule/issues), and security problems
privately as described in its [SECURITY.md](https://github.com/onurkacmaz/kule/blob/main/SECURITY.md).

Released under the [GNU AGPL-3.0](LICENSE).
