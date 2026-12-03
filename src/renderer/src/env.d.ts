declare module '*.css'

interface ImportMetaEnv {
  /** Content hash of the model files, set only by the phone build (mobile/vite.config.ts) to bust its offline cache. */
  readonly VITE_MODELS_REV?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
