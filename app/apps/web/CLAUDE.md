# app/apps/web — Angular 22 PWA

## Commands (run from app/apps/web, or from app/ with -w apps/web)
- npm run start   (ng serve — dev server)
- npm run build   (ng build — output to dist/web)
- npm run test    (ng test)
- npm run watch   (ng build --watch --configuration development)

No typecheck/format/lint scripts here. Prettier is a devDependency but has no npm script; run `npx prettier --write .` if needed.

## Scope
Angular PWA serving three audiences: public visitors, members, staff (admin).

## Conventions
- Angular 22 standalone components + signals, zoneless, lazy routes, @angular/service-worker
- Global CSS comes from the repo root assets/ui.css
- Inline SVG icons from gen/lib.js (do not add an icon library)
- i18n: en first; keys for zu, ss, xh, st, af
- Offline: service worker app shell, offline RSVP/journal queue, cached member card

## Hard rules
- Never hardcode secrets or expose sensitive data in the frontend.
- Every API call must hit a route that exists under /api/v1 and match its response shape.
- Do not add ESLint — this repo has no ESLint config.
- Do not create a package.json at the repo root.
