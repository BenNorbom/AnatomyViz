# AnatomyViz Wallpapers (iPhone)

A small web app that renders the AnatomyViz 3D models at your iPhone's exact screen resolution and saves the result as a wallpaper. It installs to the Home Screen from Safari and works offline after the first load.

It is separate from the Windows app: it lives only in this folder (plus `.github/workflows/wallpaper-pages.yml`) and reads the desktop app's models (`src/renderer/public/models`), organ colours (`src/shared/systems.ts`) and attribution (`src/renderer/src/data/manifest.json`) at build time without changing them.

## Put it on your iPhone

1. **Publish it (once):** on GitHub, open the repo's **Settings → Pages**, and under **Build and deployment → Source** choose **GitHub Actions**. Then open **Actions → Wallpaper app (GitHub Pages) → Run workflow** (it also runs on every push that touches `wallpaper/`).
2. On your iPhone, open **https://bennorbom.github.io/AnatomyViz/** in **Safari**.
3. Tap **Share → Add to Home Screen → Add**. It now opens full screen from its own icon.

## Make a wallpaper

- **Body:** pick systems (bones, muscles, organs, arteries, veins, nerves, brain & CNS, cartilage & ligaments) and a view.
- **Look:** Atlas (the desktop app's colours), X-ray (soft tissue see-through over bone), Glow (edge-lit, best on black), or Mono, plus a background and accent colour.
- **Frame:** whole body, head & neck, torso or pelvis & legs; drag the preview to rotate or move up/down, pinch to zoom. "Leave room for the clock" keeps the top of the screen clear for the Lock Screen clock. **Size** defaults to the phone you're using.
- Tap **Create wallpaper**, then **Save to Photos → Save Image**. In Photos: **Share → Use as Wallpaper**. Turning off **Perspective Zoom** there keeps the framing exactly as previewed.

Models load per system the first time you turn it on (muscles are the largest, about 8.5 MB), so the first load is best on Wi-Fi.

## Develop

```
npx vite --config wallpaper/vite.config.ts --host   # open the printed Network URL on your phone (same Wi-Fi)
npx vite build --config wallpaper/vite.config.ts    # output in dist/wallpaper
```

Model credit: BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International (shown in the app).
