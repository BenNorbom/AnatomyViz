// Standalone build for the iPhone wallpaper web app.
// Reuses the desktop app's GLB models and colours without touching any desktop-app file.
//
//   npx vite --config wallpaper/vite.config.ts            # dev server (add --host to open it on your phone)
//   npx vite build --config wallpaper/vite.config.ts      # builds to dist/wallpaper (already git-ignored)

import { defineConfig, type Plugin } from 'vite'
import { createReadStream, readFileSync, readdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { SYSTEMS, colorOf, type System } from '../src/shared/systems'

const ROOT = resolve(__dirname, '..')
const MODELS_DIR = resolve(ROOT, 'src/renderer/public/models')
const MANIFEST = resolve(ROOT, 'src/renderer/src/data/manifest.json')

/** Serves the desktop app's models at ./models/ in dev and copies them into the build. */
function sharedModels(): Plugin {
  return {
    name: 'wallpaper-shared-models',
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

/**
 * virtual:anatomy-colors — per-system display settings plus the few per-mesh tints (organs) computed with
 * the desktop app's own colorOf(), so the 1.2 MB manifest never ships to the phone.
 */
function anatomyColors(): Plugin {
  const ID = 'virtual:anatomy-colors'
  return {
    name: 'wallpaper-anatomy-colors',
    resolveId: (id) => (id === ID ? '\0' + ID : null),
    load(id) {
      if (id !== '\0' + ID) return null
      const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as {
        attribution: string
        structures: Record<string, { name: string }>
        meshes: Record<string, { structureId: string; system: System }>
      }
      const systems = SYSTEMS.map((s) => ({ id: s.id, label: s.label, bundle: s.bundle, color: s.color, roughness: s.roughness }))
      const tints: Record<string, string> = {}
      for (const [file, m] of Object.entries(manifest.meshes)) {
        const c = colorOf(m.system, manifest.structures[m.structureId]?.name ?? '')
        if (c !== SYSTEMS.find((s) => s.id === m.system)!.color) tints[file] = c
      }
      return `export const SYSTEMS = ${JSON.stringify(systems)}
export const TINTS = ${JSON.stringify(tints)}
export const ATTRIBUTION = ${JSON.stringify(manifest.attribution)}`
    }
  }
}

export default defineConfig({
  root: __dirname,
  base: './',
  publicDir: resolve(__dirname, 'public'),
  plugins: [sharedModels(), anatomyColors()],
  build: {
    outDir: resolve(ROOT, 'dist/wallpaper'),
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 1000
  },
  server: { port: 5180 }
})
