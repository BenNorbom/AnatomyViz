import { contextBridge, ipcRenderer } from 'electron'
import type { LoadResult, ProgressData } from '../shared/progress'

const api = {
  loadProgress: (): Promise<LoadResult> => ipcRenderer.invoke('progress:load'),
  saveProgress: (d: ProgressData): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('progress:save', d),
  saveProgressSync: (d: ProgressData): { ok: boolean; error?: string } =>
    ipcRenderer.sendSync('progress:save-sync', d),
  exportProgress: (): Promise<{ ok: boolean; path?: string }> => ipcRenderer.invoke('progress:export'),
  importProgress: (): Promise<{ ok: boolean; result?: LoadResult; error?: string }> =>
    ipcRenderer.invoke('progress:import'),
  appInfo: (): Promise<{ version: string; userData: string }> => ipcRenderer.invoke('app:info'),
  reportError: (title: string, body: string): Promise<void> =>
    ipcRenderer.invoke('app:report', title, body)
}

export type AnatomyApi = typeof api
contextBridge.exposeInMainWorld('anatomy', api)
