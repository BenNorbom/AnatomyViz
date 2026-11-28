import type { LoadResult, ProgressData } from '../shared/progress'

declare global {
  interface Window {
    anatomy: {
      loadProgress(): Promise<LoadResult>
      saveProgress(d: ProgressData): Promise<{ ok: boolean; error?: string }>
      saveProgressSync(d: ProgressData): { ok: boolean; error?: string }
      exportProgress(): Promise<{ ok: boolean; path?: string }>
      importProgress(): Promise<{ ok: boolean; result?: LoadResult; error?: string }>
      appInfo(): Promise<{ version: string; userData: string }>
      reportError(title: string, body: string): Promise<void>
    }
  }
}
export {}
