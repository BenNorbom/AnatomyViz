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
import { createHash } from 'node:crypto'

const ROOT = resolve(__dirname, '..')
const MODELS_DIR = resolve(ROOT, 'src/renderer/public/models')
const VERSION = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')).version as string
const MODEL_FILES = readdirSync(MODELS_DIR).filter((f) => f.endsWith('.glb')).sort()
/** Content hash of the models: changes whenever any model changes, so phones never mix new data with cached old models. */
const MODELS_REV = (() => {
  const h = createHash('sha256')
  for (const f of MODEL_FILES) h.update(f).update(readFileSync(resolve(MODELS_DIR, f)))
  return h.digest('hex').slice(0, 12)
})()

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
      for (const f of MODEL_FILES) {
        this.emitFile({ type: 'asset', fileName: `models/${f}`, source: readFileSync(resolve(MODELS_DIR, f)) })
      }
      // Offline worker with a cache name tied to this version and these models (see mobile/sw.js).
      const sw = readFileSync(resolve(__dirname, 'sw.js'), 'utf8').replace("'anatomyviz-app-__CACHE_REV__'", `'anatomyviz-app-${VERSION}-${MODELS_REV}'`)
      if (!sw.includes(MODELS_REV)) throw new Error('mobile/sw.js: cache name placeholder not found, phones would keep stale models')
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw })
    }
  }
}

export default defineConfig({
  root: __dirname,
  base: './',
  publicDir: resolve(__dirname, 'public'),
  envDir: ROOT, // VITE_SUPABASE_URL etc. come from the repo root's .env files, as for the desktop app
  resolve: { alias: { '@shared': resolve(ROOT, 'src/shared') } },
  define: { __APP_VERSION__: JSON.stringify(VERSION), 'import.meta.env.VITE_MODELS_REV': JSON.stringify(MODELS_REV) },
  plugins: [react(), sharedModels()],
  build: {
    outDir: resolve(ROOT, 'dist/mobile'),
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 3000
  },
  server: { port: 5181 }
})
