# bible-reader — React + Vite offline Bible reader

## Commands (run from bible-reader/)
- npm run dev            (copy-ort + vite dev server)
- npm run build          (copy-ort + vite build)
- npm run build:bundled  (VITE_BUNDLED_VOICE=1 vite build)
- npm run preview        (vite preview)
- npm run test           (vitest run)
- npm run typecheck      (tsc --noEmit)
- npm run test:e2e       (node e2e/smoke.mjs)
- npm run check:contrast (node scripts/check-contrast.mjs)
- npm run cap:sync       (build:bundled + cap sync)
- npm run android:apk    (cap:sync + gradlew assembleDebug)
- npm run android:release
- npm run ios:open
- npm run electron       (build:bundled + electron .)
- npm run electron:dist  (build:bundled + electron-builder)

## Scope
Offline-first Bible reader: offline Bibles, Strong's, commentaries, reading plans.
Built to /bible/ and embedded by the Angular PWA in an iframe with ?embed=1;
a postMessage bridge syncs progress to the API, notes to the journal, share to WhatsApp.
Has a scoped service worker separate from the PWA.

## Stack
- React 18 + Vite 6 + TypeScript
- Chakra UI v2 + framer-motion; @fontsource fonts
- onnxruntime-web + piper wasm for on-device narration
- Capacitor 7 (android/ios), Electron (desktop)
- playwright for e2e

## Conventions
- TypeScript strict; typecheck with tsc --noEmit before done
- Build output goes to /bible/ when integrated (iframe embed, ?embed=1)
- Voice/narration assets are large: build:bundled is for packaged apps, plain build for the web
- i18n: en first; keys for zu, ss, xh, st, af

## Hard rules
- Never hardcode secrets.
- Keep the embed contract: ?embed=1 param and the postMessage bridge shape.
- Do not create a package.json at the repo root. Manifests live in app/ and bible-reader/.
