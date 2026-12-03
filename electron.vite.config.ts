import { defineConfig } from 'electron-vite'
import { loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

/** Lets the renderer's Content-Security-Policy reach the accounts server (VITE_SUPABASE_URL), if one is configured. */
function accountCsp(mode: string): Plugin {
  const url = process.env.VITE_SUPABASE_URL || loadEnv(mode, __dirname, 'VITE_').VITE_SUPABASE_URL
  let origin = ''
  try {
    if (url) origin = new URL(url).origin
  } catch {
    throw new Error(`VITE_SUPABASE_URL is not a valid URL: ${url}`)
  }
  return {
    name: 'account-csp',
    transformIndexHtml: (html) => html.replace('__ACCOUNT_ORIGIN__', origin)
  }
}

export default defineConfig(({ mode }) => ({
  main: {
    resolve: { alias: { '@shared': resolve(__dirname, 'src/shared') } }
  },
  preload: {},
  renderer: {
    envDir: __dirname,
    resolve: { alias: { '@shared': resolve(__dirname, 'src/shared') } },
    plugins: [react(), accountCsp(mode)]
  }
}))
