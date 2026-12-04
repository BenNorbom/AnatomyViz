import { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } from 'electron'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ProgressStore } from './progressStore'
import { initUpdater } from './updater'
import type { ProgressData } from '../shared/progress'

// Keep the progress folder fixed forever so updates find old progress: %APPDATA%\AnatomyViz on Windows,
// ~/Library/Application Support/AnatomyViz on a Mac. It keeps the app's old name (AnatomyViz, renamed Prosect
// in v1.3.1); the folder is set directly so menus and dialogs still say Prosect.
app.setPath('userData', process.env.ANATOMYVIZ_USER_DATA || path.join(app.getPath('appData'), 'AnatomyViz'))

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }
])

const REPO_URL = 'https://github.com/BenNorbom/Prosect'
let store: ProgressStore

function rendererDir() {
  return path.join(__dirname, '../renderer')
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1000,
    minHeight: 640,
    backgroundColor: '#14161a',
    title: 'Prosect',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: false,
      nodeIntegration: false
    }
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(REPO_URL) || url.startsWith('https://github.com/settings/tokens')) shell.openExternal(url)
    return { action: 'deny' }
  })
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadURL('app://bundle/index.html')
}

app.whenReady().then(() => {
  const root = rendererDir()
  protocol.handle('app', (req) => {
    const { pathname } = new URL(req.url)
    const target = path.normalize(path.join(root, decodeURIComponent(pathname)))
    if (!target.startsWith(root)) return new Response('forbidden', { status: 403 })
    return net.fetch(pathToFileURL(target).toString())
  })

  store = new ProgressStore(app.getPath('userData'))

  ipcMain.handle('progress:load', () => store.load())
  ipcMain.handle('progress:save', (_e, data: ProgressData) => store.save(data))
  ipcMain.on('progress:save-sync', (e, data: ProgressData) => {
    try {
      e.returnValue = store.save(data)
    } catch (err) {
      e.returnValue = { ok: false, error: String(err) }
    }
  })
  ipcMain.handle('progress:export', async () => {
    const res = await dialog.showSaveDialog({
      title: 'Export Prosect progress',
      defaultPath: `prosect-progress-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (res.canceled || !res.filePath) return { ok: false }
    store.exportTo(res.filePath)
    return { ok: true, path: res.filePath }
  })
  ipcMain.handle('progress:import', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Import Prosect progress',
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile']
    })
    if (res.canceled || !res.filePaths[0]) return { ok: false }
    try {
      return { ok: true, result: store.importFrom(res.filePaths[0]) }
    } catch (err) {
      return { ok: false, error: (err as Error).message }
    }
  })
  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    userData: app.getPath('userData')
  }))
  ipcMain.handle('app:report', (_e, title: string, body: string) => {
    const url = `${REPO_URL}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}&labels=accuracy`
    shell.openExternal(url)
  })

  initUpdater()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
