import { useEffect, useState } from 'react'
import { useApp } from '../state/store'
import { ATTRIBUTION, STRUCTURE_LIST } from '../data/catalog'
import { describeUpdate, installUpdate, useUpdateStatus } from '../ui/UpdateBanner'

export function Settings() {
  const progress = useApp((s) => s.progress)
  const update = useApp((s) => s.update)
  const load = useApp((s) => s.load)
  const [info, setInfo] = useState<{ version: string; userData: string } | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    window.anatomy?.appInfo().then(setInfo)
  }, [])
  const upd = useUpdateStatus()
  const set = (k: keyof typeof progress.settings, v: any) => update((p) => ({ ...p, settings: { ...p.settings, [k]: v } }))

  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <h1>Settings</h1>
      <div className="card col">
        <h3>Study plan</h3>
        <label className="col">
          <span className="muted small">Med school start date</span>
          <input type="date" value={progress.settings.medSchoolStart} onChange={(e) => set('medSchoolStart', e.target.value)} style={{ maxWidth: 220 }} />
        </label>
        <label className="col">
          <span className="muted small">"Name it" questions</span>
          <select value={progress.settings.nameItMode} onChange={(e) => set('nameItMode', e.target.value)} style={{ maxWidth: 320 }}>
            <option value="typed">Type the name (recommended — strongest recall)</option>
            <option value="choice">Multiple choice (easier)</option>
          </select>
        </label>
      </div>

      <div className="card col" style={{ marginTop: 14 }}>
        <h3>Your progress</h3>
        <p className="muted small">
          Progress is saved automatically to <code>{info?.userData ?? '%APPDATA%\\AnatomyViz'}\progress.json</code>, with daily backups in the
          <code> backups</code> folder. Installing a new version never touches this folder.
        </p>
        <div className="row">
          <button
            onClick={async () => {
              const r = await window.anatomy.exportProgress()
              setMsg(r.ok ? `Exported to ${r.path}` : null)
            }}
          >
            Export progress…
          </button>
          <button
            onClick={async () => {
              const r = await window.anatomy.importProgress()
              if (r.ok) {
                await load()
                setMsg('Progress imported (your previous progress was backed up first).')
              } else if (r.error) setMsg(r.error)
            }}
          >
            Import progress…
          </button>
        </div>
        {msg && <div className="small">{msg}</div>}
      </div>

      <div className="card col" style={{ marginTop: 14 }}>
        <h3>Updates</h3>
        <div className="small" data-testid="update-status">{describeUpdate(upd)}</div>
        <div className="row">
          <button onClick={() => window.anatomy?.checkForUpdates()} disabled={upd.state === 'checking' || upd.state === 'downloading'}>
            Check for updates
          </button>
          {upd.state === 'ready' && (
            <button className="primary" onClick={installUpdate}>
              Restart to update
            </button>
          )}
        </div>
        <div className="small muted">New versions download in the background. Your progress folder is never touched by updates.</div>
      </div>

      <div className="card col" style={{ marginTop: 14 }}>
        <h3>About</h3>
        <div className="small">AnatomyViz {info?.version ?? ''} · {STRUCTURE_LIST.length} structures (bones & muscles)</div>
        <div className="small muted">
          3D models: {ATTRIBUTION}. Some muscles absent from BodyParts3D 4.0 (e.g. latissimus dorsi, rectus abdominis, muscles of mastication and
          facial expression) come from BodyParts3D 3.0 (© DBCLS, CC BY-SA 2.1 Japan) and were aligned to the 4.0 body with a measured warp.
        </div>
        <div className="small muted">
          Structure names follow the Foundational Model of Anatomy (FMA). Pelvic and perineal genital structures and skin are intentionally not
          included.
        </div>
      </div>
    </div>
  )
}
