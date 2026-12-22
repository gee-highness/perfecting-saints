# CLAUDE.md

Windows 11, PowerShell. Repo root: D:\Code\perfecting-saints

## Commands (run from the listed folder)

### app/ — Angular PWA + Express API workspace
- Build all:       npm run build        (build:api, then build:web)
- Build API only:  npm run build:api
- Build web only:  npm run build:web
- API tests:       npm run test:api     (vitest, 31 tests)
- API dev:         npm run dev:api      (tsx watch)
- Web dev:         npm run start:web    (ng serve)
- Seed DB:         npm run seed

### app/apps/api — Express 5, TypeScript, ESM
- npm run build    (tsc -p tsconfig.json)
- npm run test     (vitest run)
- npm run dev      (tsx watch src/server.ts)
- npm run seed     (tsx src/seed.ts)

### app/apps/web — Angular 22
- npm run build    (ng build)
- npm run test     (ng test)
- npm run start    (ng serve)

### bible-reader — React + Vite
- npm run build
- npm run test      (vitest run)
- npm run typecheck (tsc --noEmit)

There is NO package.json at the repo root. Do not create one. Run npm from app/ or bible-reader/.

## Layout
- app/apps/web      — Angular 22 PWA (public, member, admin)
- app/apps/api      — Express 5 API under /api/v1, seed script, tests
- bible-reader/     — React + Vite Bible reader, built to /bible/, iframed by the PWA
- docs/             — documentation
- project/          — 140 design files (*.dc.html), the visual truth
- assets/ui.css     — global stylesheet
- gen/              — generators (gen/lib.js inline SVG icons)
- html/             — static html

## Conventions
- Angular 22 standalone + signals, zoneless, lazy routes, service worker
- API: Express 5 under /api/v1, Mongoose/MongoDB Atlas, zod, helmet, rate limits, audit log
- Auth: JWT access 15 min + rotating refresh cookie, bcrypt cost 12
- i18n: en first; keys for zu, ss, xh, st, af
- Offline: service worker app shell, offline RSVP/journal queue

## Hard rules
- Never hardcode secrets. .env is protected. JWT secrets must not be the dev defaults.
- Never expose secrets or sensitive data in the frontend.
- Every route the Angular app calls must exist on the API, with matching response shapes.
- Do not create a package.json at the repo root.
- Verify with: cd app; npm run build; npm run test:api

## Self-correction list (append when a mistake recurs)
- Created a root package.json with fake scripts — do NOT. Manifests live in app/ and bible-reader/.
- Fought ESLint flat-config at the root — this repo has no ESLint config. Do not add one.
- Assumed npm test works at the root — it does not; use the app/ workspaces.
