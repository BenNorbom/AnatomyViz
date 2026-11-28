import { app, BrowserWindow, ipcMain } from 'electron'
import { autoUpdater } from 'electron-updater'

/**
 * Auto-update from GitHub Releases (public repo BenNorbom/AnatomyViz).
 * - Checks on launch and every 4 hours; downloads in the background.
 * - Never installs silently mid-study: the renderer shows "Restart to update" and the user decides.
 * - Progress lives in %APPDATA%\AnatomyViz, which the installer never touches, and the renderer
 *   force-saves before asking us to install.
 */
export type UpdateStatus =
  | { state: 'idle' | 'checking' | 'none' | 'disabled' }
  | { state: 'available' | 'downloading'; version?: string; percent?: number }
  | { state: 'ready'; version: string }
  | { state: 'error'; message: string }

let status: UpdateStatus = { state: 'idle' }

function broadcast(s: UpdateStatus) {
  status = s
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('update:status', s)
}

export function initUpdater() {
  const enabled = app.isPackaged && !process.env.ANATOMYVIZ_NO_UPDATE
  ipcMain.handle('update:get', () => status)
  ipcMain.handle('update:check', async () => {
    if (!enabled) {
      broadcast({ state: 'disabled' })
      return status
    }
    try {
      await autoUpdater.checkForUpdates()
    } catch (e) {
      broadcast({ state: 'error', message: (e as Error).message })
    }
    return status
  })
  ipcMain.handle('update:install', () => {
    if (status.state === 'ready') autoUpdater.quitAndInstall(true, true)
  })
  if (!enabled) {
    status = { state: 'disabled' }
    return
  }

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true // if the user just quits, the update installs on exit
  autoUpdater.on('checking-for-update', () => broadcast({ state: 'checking' }))
  autoUpdater.on('update-not-available', () => broadcast({ state: 'none' }))
  autoUpdater.on('update-available', (i) => broadcast({ state: 'available', version: i.version }))
  autoUpdater.on('download-progress', (p) => broadcast({ state: 'downloading', percent: Math.round(p.percent) }))
  autoUpdater.on('update-downloaded', (i) => broadcast({ state: 'ready', version: i.version }))
  autoUpdater.on('error', (e) => broadcast({ state: 'error', message: e?.message ?? String(e) }))

  const check = () => autoUpdater.checkForUpdates().catch((e) => broadcast({ state: 'error', message: String(e?.message ?? e) }))
  setTimeout(check, 5000)
  setInterval(check, 4 * 60 * 60 * 1000)
}
