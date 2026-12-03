/// <reference types="vite/client" />
declare module '*.css'

interface ImportMetaEnv {
  /** Supabase project URL for accounts, e.g. https://abcd1234.supabase.co (accounts are off when unset). */
  readonly VITE_SUPABASE_URL?: string
  /** The project's public "anon" key (safe to ship: Row Level Security protects each user's data). */
  readonly VITE_SUPABASE_ANON_KEY?: string
  /** Page that sign-up and password-reset email links open (default: the web app on GitHub Pages). */
  readonly VITE_AUTH_REDIRECT_URL?: string
  /** Content hash of the model files, set only by the phone build (mobile/vite.config.ts) to bust its offline cache. */
  readonly VITE_MODELS_REV?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
