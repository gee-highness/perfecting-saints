# Bible Reader

An offline-first Bible reader with natural, human-sounding narration that runs **entirely on your device**.
One codebase ships as a PWA, an Android app, an iOS app and Windows / macOS / Linux desktop apps.

## Features
- **Bible library: 1,500+ more translations in 1,100+ languages** (Free Use Bible API by AO Lab, downloaded on demand and stored for offline use; right-to-left supported; device voices for non-English), plus 12 built-in versions (KJV, ESV, NIV, YLT, Amplified + public-domain WEB, ASV, BBE, Darby, Webster, Rotherham, Geneva 1599 — see `public/bibles/LICENSES.md`), side-by-side **version compare**, **cross-references** (OpenBible.info, CC-BY), 8 **reading plans** with streaks, full-text search, bookmarks, favourites, highlights, journal, reading goals & streaks
- **Natural voice** (Piper neural TTS, on-device, ~4–5× faster than real time): 2 English voices (Lessac, Ryan), a distinct voice for the words of Jesus, continuous chapter-to-chapter reading, sleep timer, lock-screen controls
- **Strong's numbers** (KJV+ with 349k tagged words, 14k-entry Hebrew/Greek dictionary, "where else is this word used?") and **7 commentaries** (Matthew Henry built in; Gill, JFB, Clarke, Calvin, Keil-Delitzsch, Tyndale downloadable for offline)
- **Study tools**: verse notes with tags (Markdown export), spaced-repetition memorisation, prayer list with answered tracking, shareable verse image cards, words of Jesus in red (WEB), search with "phrases", -exclusions and testament filters, print / save as PDF, audio export (WAV), "listen to today's reading", encrypted passphrase backup
- Device-voice fallback, 14 themes (incl. OLED, sepia, two high-contrast), 68 bundled typefaces
- Accessible: focus-trapped dialogs, Esc to close, 44 px targets, reduced-motion support, WCAG-AA themes (`npm run check:contrast`)

## Everything works offline
| Asset | Size |
|---|---|
| App shell + 68 fonts (precached by the service worker) | ~5 MB |
| 5 preinstalled Bible versions | ~24 MB (≈7 MB compressed) |
| 7 extra Bible versions (download on demand on web, bundled in native apps) | ~4.3 MB each |
| Natural-voice runtime (ONNX WASM + phonemizer) | ~30 MB |
| Natural-voice model (Lessac or Ryan, int8-compressed) | ~16 MB per voice (2 voices) |
| **Everything** | **≈ 148 MB** |

* **Native apps (Android / iOS / desktop)** bundle the voice, so they are fully offline from first launch (Android APK ≈ 91 MB).
* **Web/PWA** installs the app + Bibles (~30 MB) automatically; the voice (~16 MB + ~30 MB speech runtime) is an opt-in one-time download in *Settings → Audio*, then cached.

## Develop
```bash
npm install
npm run dev            # web dev server
npm test               # unit tests
npm run typecheck
```

## Build for every device
| Target | Command | Output |
|---|---|---|
| Web / PWA | `npm run build` | `dist/` |
| Android APK | `npm run android:apk` | `android/app/build/outputs/apk/debug/app-debug.apk` |
| Android release | `npm run android:release` (needs signing config) | APK + AAB |
| iOS | `npm run ios:open` (macOS + Xcode), then Archive | `.ipa` |
| Desktop | `npm run electron:dist` (run on each OS) | `release/` (`.exe`, `.dmg`, `.AppImage`, `.deb`) |

`npm run build:bundled` builds the web app marked as native: both int8-compressed voices in `public/voices` count as installed (shrunk 4× with `scripts/quantize-voice.py`).
The GitHub Actions workflow `.github/workflows/build.yml` builds all of the above and uploads them as artifacts. Android/iOS/desktop builds are unsigned by default; add your own signing for store distribution.

## Signing for the Play Store / App Store
* **Android:** create a keystore, then add repository secrets `ANDROID_KEYSTORE_BASE64` (`base64 -w0 release.keystore`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. The workflow then also produces a signed release APK and AAB. Locally set `ANDROID_KEYSTORE_PATH`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` and run `npm run android:release`.
* **iOS:** open `ios/App/App.xcworkspace` in Xcode, choose your team and archive.

## Tests
`npm test` (unit), `npm run typecheck`, `npm run check:contrast`, `npm run test:e2e` (browser smoke test against the production build; set `CHROMIUM_PATH` to use an existing Chromium).

## Study data
Strong's numbers and Matthew Henry are generated once by `scripts/build-strongs.mjs` and `scripts/build-commentary.mjs` (output is committed under `public/strongs`, `public/commentary`, `public/bibles/kjvs.json`; ~45 MB). They are not precached on the web: they download on first use or from Settings → Data, and are bundled in native apps. Sources and licences: `public/strongs/LICENSE.md`.

## Credits
Library translations are served by the [Free Use Bible API](https://bible.helloao.org) (AO Lab, MIT-licensed software). Each translation keeps its own licence, shown in the library and in Settings → Bible. Texts that forbid commercial use or adaptation are hidden unless you opt in, and are meant for private reading only.

## Notes
* Natural voice speed depends on the device. If a phone is slower than real time the app shows a hint and you can switch to the device voice.
* Android background playback with the screen off depends on the WebView; a foreground-service plugin can be added if needed.
