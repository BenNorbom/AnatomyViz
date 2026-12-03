// iPhone build of the AnatomyViz learning app.
// Builds the unchanged desktop renderer (src/renderer/src) as an installable web app. Electron's preload
// bridge is replaced by mobile/anatomy-web.ts and the layout is adapted for phones by mobile/mobile.css.
// No desktop file is modified.
//
//   npx vite --config mobile/vite.config.ts --host     # dev server; open the Network URL on your phone
//   npx vite build --config mobile/vite.config.ts      # builds to dist/mobile (already git-ignored)

import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createReadStream, existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(__dirname, '..')
const MODELS_DIR = resolve(ROOT, 'src/renderer/public/models')
const VERSION = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')).version as string

/** Serves the desktop app's models at ./models/ in dev and copies them into the build. */
function sharedModels(): Plugin {
  return {
    name: 'mobile-shared-models',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = req.url?.match(/\/models\/([\w-]+\.glb)(\?.*)?$/)
        const file = m && resolve(MODELS_DIR, m[1])
        if (!file || !existsSync(file)) return next()
        res.setHeader('Content-Type', 'model/gltf-binary')
        createReadStream(file).pipe(res)
      })
    },
    generateBundle() {
      for (const f of readdirSync(MODELS_DIR).filter((f) => f.endsWith('.glb'))) {
        this.emitFile({ type: 'asset', fileName: `models/${f}`, source: readFileSync(resolve(MODELS_DIR, f)) })
      }
    }
  }
}

export default defineConfig({
  root: __dirname,
  base: './',
  publicDir: resolve(__dirname, 'public'),
  envDir: ROOT, // VITE_SUPABASE_URL etc. come from the repo root's .env files, as for the desktop app
  resolve: { alias: { '@shared': resolve(ROOT, 'src/shared') } },
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  plugins: [react(), sharedModels()],
  build: {
    outDir: resolve(ROOT, 'dist/mobile'),
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 3000
  },
  server: { port: 5181 }
})
