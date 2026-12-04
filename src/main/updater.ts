import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { autoUpdater } from 'electron-updater'

/**
 * Auto-update from GitHub Releases (public repo BenNorbom/Prosect, formerly AnatomyViz: GitHub redirects the old name).
 * - Checks on launch and every 4 hours; downloads in the background.
 * - Never installs silently mid-study: the renderer shows "Restart to update" and the user decides.
 * - Mac: the app is not signed with an Apple Developer ID, and macOS only lets signed apps replace themselves,
 *   so on a Mac it only checks: the banner offers the new version's download page instead.
 * - Progress lives in %APPDATA%\AnatomyViz (the old name, kept), which the installer never touches, and the renderer
 *   force-saves before asking us to install.
 */
export type UpdateStatus =
  | { state: 'idle' | 'checking' | 'none' | 'disabled' }
  | { state: 'available' | 'downloading'; version?: string; percent?: number }
  | { state: 'ready'; version: string }
  | { state: 'manual'; version: string }
  | { state: 'error'; message: string }

let status: UpdateStatus = { state: 'idle' }
const MANUAL = process.platform === 'darwin'
/** Download page with the Mac installer and its install steps. */
const DOWNLOAD_PAGE = 'https://bennorbom.github.io/anatomy/#prosect-download'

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
    else if (status.state === 'manual') void shell.openExternal(DOWNLOAD_PAGE)
  })
  if (!enabled) {
    status = { state: 'disabled' }
    return
  }

  autoUpdater.autoDownload = !MANUAL
  autoUpdater.autoInstallOnAppQuit = !MANUAL // if the user just quits, the update installs on exit
  autoUpdater.on('checking-for-update', () => broadcast({ state: 'checking' }))
  autoUpdater.on('update-not-available', () => broadcast({ state: 'none' }))
  autoUpdater.on('update-available', (i) => broadcast(MANUAL ? { state: 'manual', version: i.version } : { state: 'available', version: i.version }))
  autoUpdater.on('download-progress', (p) => broadcast({ state: 'downloading', percent: Math.round(p.percent) }))
  autoUpdater.on('update-downloaded', (i) => broadcast({ state: 'ready', version: i.version }))
  autoUpdater.on('error', (e) => broadcast({ state: 'error', message: e?.message ?? String(e) }))

  const check = () => autoUpdater.checkForUpdates().catch((e) => broadcast({ state: 'error', message: String(e?.message ?? e) }))
  setTimeout(check, 5000)
  setInterval(check, 4 * 60 * 60 * 1000)
}
