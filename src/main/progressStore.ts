import fs from 'node:fs'
import path from 'node:path'
import {
  CURRENT_SCHEMA_VERSION,
  emptyProgress,
  DEFAULT_SETTINGS,
  type LoadResult,
  type ProgressData
} from '../shared/progress'

/**
 * Durable progress storage.
 *  - Lives in Electron's userData dir (%APPDATA%\AnatomyViz, named for the app's old name) which installers never touch.
 *  - Atomic writes (tmp file + rename) so a crash mid-write can't corrupt progress.
 *  - Rolling daily backups + a backup before every schema migration.
 *  - Files from a NEWER schema are opened read-only and never overwritten.
 */

const FILE = 'progress.json'
const BACKUP_DIR = 'backups'
const MAX_DAILY_BACKUPS = 7

type Migration = (d: any) => any
/** migrations[n] upgrades a schemaVersion n file to n+1. */
const migrations: Record<number, Migration> = {
  // v0 = early dev format without settings/activity
  0: (d) => ({
    ...emptyProgress(),
    ...d,
    settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) },
    activity: d.activity ?? {},
    notes: d.notes ?? {},
    lessons: d.lessons ?? {},
    items: d.items ?? {},
    schemaVersion: 1
  })
}

export class ProgressStore {
  readonly file: string
  readonly backupDir: string
  private readOnly = false

  constructor(private dir: string) {
    this.file = path.join(dir, FILE)
    this.backupDir = path.join(dir, BACKUP_DIR)
  }

  load(): LoadResult {
    fs.mkdirSync(this.dir, { recursive: true })
    if (!fs.existsSync(this.file)) {
      return { data: emptyProgress(), readOnly: false, path: this.file }
    }
    let raw: any
    try {
      raw = JSON.parse(fs.readFileSync(this.file, 'utf8'))
    } catch {
      // Corrupt main file: keep it aside and fall back to the newest backup.
      const corrupt = this.file + '.corrupt-' + Date.now()
      fs.copyFileSync(this.file, corrupt)
      const fromBackup = this.newestBackup()
      if (fromBackup) {
        raw = JSON.parse(fs.readFileSync(fromBackup, 'utf8'))
      } else {
        return {
          data: emptyProgress(),
          readOnly: false,
          path: this.file,
          warning: `Progress file was unreadable and was saved as ${path.basename(corrupt)}. Starting fresh.`
        }
      }
    }
    const v = typeof raw?.schemaVersion === 'number' ? raw.schemaVersion : 0
    if (v > CURRENT_SCHEMA_VERSION) {
      this.readOnly = true
      return {
        data: raw as ProgressData,
        readOnly: true,
        path: this.file,
        warning:
          'Your progress was saved by a newer version of Prosect. This older version will not overwrite it — please install the latest version.'
      }
    }
    if (v < CURRENT_SCHEMA_VERSION) {
      this.backup(`pre-migration-v${v}`)
      let d = raw
      for (let i = v; i < CURRENT_SCHEMA_VERSION; i++) d = migrations[i](d)
      this.writeAtomic(d)
      return { data: d, readOnly: false, path: this.file }
    }
    return { data: raw as ProgressData, readOnly: false, path: this.file }
  }

  save(data: ProgressData): { ok: boolean; error?: string } {
    if (this.readOnly) return { ok: false, error: 'read-only (newer schema on disk)' }
    if (!data || data.schemaVersion !== CURRENT_SCHEMA_VERSION) {
      return { ok: false, error: 'refusing to save unexpected schema version' }
    }
    data.updatedAt = new Date().toISOString()
    this.writeAtomic(data)
    this.dailyBackup()
    return { ok: true }
  }

  exportTo(dest: string): void {
    if (fs.existsSync(this.file)) fs.copyFileSync(this.file, dest)
    else fs.writeFileSync(dest, JSON.stringify(emptyProgress(), null, 2))
  }

  /** Validate and import a previously exported file (backs up current first). */
  importFrom(src: string): LoadResult {
    const raw = JSON.parse(fs.readFileSync(src, 'utf8'))
    if (typeof raw !== 'object' || raw === null || typeof raw.items !== 'object') {
      throw new Error('That file does not look like a Prosect progress export.')
    }
    if ((raw.schemaVersion ?? 0) > CURRENT_SCHEMA_VERSION) {
      throw new Error('That export came from a newer version of Prosect. Update the app first.')
    }
    this.backup('pre-import')
    this.readOnly = false
    fs.writeFileSync(this.file + '.import-tmp', JSON.stringify(raw))
    fs.renameSync(this.file + '.import-tmp', this.file)
    return this.load()
  }

  private writeAtomic(data: ProgressData) {
    fs.mkdirSync(this.dir, { recursive: true })
    const tmp = this.file + '.tmp'
    fs.writeFileSync(tmp, JSON.stringify(data, null, 1), 'utf8')
    fs.renameSync(tmp, this.file)
  }

  private backup(tag: string) {
    if (!fs.existsSync(this.file)) return
    fs.mkdirSync(this.backupDir, { recursive: true })
    fs.copyFileSync(this.file, path.join(this.backupDir, `progress-${tag}-${Date.now()}.json`))
  }

  private dailyBackup() {
    fs.mkdirSync(this.backupDir, { recursive: true })
    const day = new Date().toISOString().slice(0, 10)
    const target = path.join(this.backupDir, `progress-daily-${day}.json`)
    if (!fs.existsSync(target)) {
      fs.copyFileSync(this.file, target)
      const dailies = fs
        .readdirSync(this.backupDir)
        .filter((f) => f.startsWith('progress-daily-'))
        .sort()
      while (dailies.length > MAX_DAILY_BACKUPS) {
        fs.rmSync(path.join(this.backupDir, dailies.shift()!))
      }
    }
  }

  private newestBackup(): string | null {
    if (!fs.existsSync(this.backupDir)) return null
    const files = fs
      .readdirSync(this.backupDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => path.join(this.backupDir, f))
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)
    return files[0] ?? null
  }
}
