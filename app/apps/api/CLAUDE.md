# app/apps/api — Express 5 API

## Commands (run from app/apps/api, or from app/ with -w apps/api)
- npm run dev     (tsx watch src/server.ts)
- npm run build   (tsc -p tsconfig.json — output to dist/)
- npm run start   (node dist/server.js)
- npm run test    (vitest run — 31 tests: auth, roles, kids)
- npm run seed    (tsx src/seed.ts)

TypeScript ESM ("type": "module"). No typecheck/format/lint scripts.

## Scope
Express 5 API under /api/v1, Mongoose/MongoDB Atlas, seed script, tests.

## Conventions
- Routes under /api/v1
- Auth: JWT access (15 min) + rotating refresh cookie; bcrypt cost 12
- zod for validation, helmet for headers, express-rate-limit for limits, audit log
- Modules: bcryptjs, cookie-parser, cors, dotenv, express, express-rate-limit,
  helmet, jsonwebtoken, mongoose, nodemailer, web-push, zod

## Hard rules
- Never hardcode secrets. .env is protected. JWT secrets must not be the dev defaults.
- Every route the Angular app calls must exist here, with matching response shapes.
- Do not add ESLint — this repo has no ESLint config.
- Do not create a package.json at the repo root.
