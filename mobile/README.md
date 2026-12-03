# AnatomyViz for iPhone

The full AnatomyViz learning app (Home, Explore, guided Lessons, Dissect, Practice with spaced repetition, Settings) as an iPhone Home Screen app. It is the same React code as the Windows app, built for the browser; nothing in the desktop app is modified.

## Install

1. On your iPhone, open **https://bennorbom.github.io/AnatomyViz/** in **Safari**.
2. Tap **Share → Add to Home Screen → Add**.
3. Open it from the new icon. It runs full screen and works offline once each body system has loaded once.

The wallpaper maker is at **https://bennorbom.github.io/AnatomyViz/wallpaper/**.

## Using it on a phone

- One finger rotates the model, two fingers pinch to zoom and drag to pan. Tap a structure to identify it (Explore) or to answer "find it" questions.
- The model is on top and the lesson or structure panel is underneath; scroll the panel. Turning the phone sideways gives the desktop side-by-side layout.
- Wherever the app says "click", tap.

## Progress

- Saved automatically on the phone, with a daily backup kept for 7 days and a backup before any import.
- **Settings → Account:** sign in with the same account as on the Windows app and progress stays in step automatically (see the main README's **Accounts**).
- Without an account it is separate from the Windows app's progress. To move progress either way, use **Settings → Export progress** on one device and **Import progress** on the other (same JSON file; on iPhone export opens the share sheet, so you can save to Files or AirDrop it).
- Removing the Home Screen icon can delete the phone's saved progress, so export first.

## How it works

| File | Purpose |
| --- | --- |
| `anatomy-web.ts` | Provides `window.anatomy` (the API the desktop preload normally exposes) with on-device storage, the same migration / read-only rules as `src/main/progressStore.ts`, and share-sheet export / file-picker import |
| `main.ts` | Loads the bridge, then the unchanged `src/renderer/src/main.tsx`; saves progress when the app is backgrounded |
| `mobile.css` | Phone layout (bottom tab bar, model above panels, larger touch targets) applied only below 760 px wide |
| `public/` | Home Screen manifest and icons |
| `sw.js` | Offline service worker. The build stamps its cache name with the version and a hash of the models, and the app requests models with that hash, so a release with changed models always replaces the phone's cached copies |
| `../.github/workflows/phone-app-pages.yml` | Builds this app and the wallpaper maker and publishes both to GitHub Pages |

Updates publish automatically when `main` changes; the phone picks them up the next time the app is opened with a connection.

## Develop

```
npx vite --config mobile/vite.config.ts --host     # open the printed Network URL on your phone (same Wi-Fi)
npx vite build --config mobile/vite.config.ts      # output in dist/mobile
```
