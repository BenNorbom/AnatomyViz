import type { LoadResult, ProgressData } from '../shared/progress'

export type UpdateStatus =
  | { state: 'idle' | 'checking' | 'none' | 'disabled' }
  | { state: 'available' | 'downloading'; version?: string; percent?: number }
  | { state: 'ready'; version: string }
  /** Mac: a new version is out; the unsigned app can't replace itself, so the user downloads it. */
  | { state: 'manual'; version: string }
  | { state: 'error'; message: string }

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
      getUpdateStatus(): Promise<UpdateStatus>
      checkForUpdates(): Promise<UpdateStatus>
      installUpdate(): Promise<void>
      onUpdateStatus(cb: (s: UpdateStatus) => void): () => void
    }
  }
}
export {}
