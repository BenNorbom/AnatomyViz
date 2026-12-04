// Settings → Account: create an account, sign in / out, reset or change the password, delete the account.
// Also the sign-in screen (welcome): the app asks everyone who isn't signed in to sign in or create an account.
// Progress then follows the user to any device they sign in on (see state/sync.ts).
import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  MIN_PASSWORD,
  accountsAvailable,
  cancelPasswordReset,
  changePassword,
  clearNotice,
  completePasswordReset,
  createAccount,
  deleteAccount,
  deviceOwner,
  requestPasswordReset,
  signIn,
  signOut,
  syncNow,
  useSyncStatus,
  UnsyncedStudyError,
  type GuestChoice
} from '../state/sync'

const errorText = (e: unknown) => (e instanceof TypeError ? 'Could not reach the account server. Check your connection.' : (e as Error).message)

export function ago(iso?: string): string {
  if (!iso) return 'not yet'
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return new Date(iso).toLocaleDateString()
}

const errStyle = { color: 'var(--bad)' }

/** The last email used on this device, so someone coming back lands on "Sign in" with it filled in. */
const LAST_EMAIL_KEY = 'anatomyviz.lastEmail'
const lastEmail = () => {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) ?? ''
  } catch {
    return ''
  }
}
const rememberEmail = (email: string) => {
  try {
    localStorage.setItem(LAST_EMAIL_KEY, email.trim())
  } catch { /* storage unavailable */ }
}
const fieldStyle = { maxWidth: 320, width: '100%' }

export function AccountCard({ welcome = false }: { welcome?: boolean } = {}) {
  const st = useSyncStatus()
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(t)
  }, [])

  // Asking what to do with study on this device that belongs to no account (resolved by the buttons below).
  const [choice, setChoice] = useState<{ email: string; resolve: (c: GuestChoice | null) => void } | null>(null)
  const askGuest = (email: string) => new Promise<GuestChoice | null>((resolve) => setChoice({ email, resolve }))
  const choose = (c: GuestChoice | null) => {
    choice?.resolve(c)
    setChoice(null)
  }

  if (!accountsAvailable) return null

  let view
  if (st.recoveryEmail) view = <ResetPassword email={st.recoveryEmail} askGuest={askGuest} />
  else if (st.via === 'account') view = <SignedIn />
  else view = <SignedOut askGuest={askGuest} welcome={welcome} />
  // The form stays mounted (hidden) during the choice so it can show what happens next.
  const body = (
    <>
      {choice && <GuestChoicePanel email={choice.email} choose={choose} />}
      <div className="col" style={{ gap: 10, display: choice ? 'none' : undefined }}>
        {view}
      </div>
    </>
  )

  return (
    <div className={welcome ? 'card col welcome-card' : 'card col'} style={welcome ? undefined : { marginTop: 14 }} data-testid="account-card">
      {!welcome && <h3>Account</h3>}
      {st.notice && (
        <div className="small" style={{ color: 'var(--good)' }}>
          {st.notice}
        </div>
      )}
      {body}
    </div>
  )
}

function GuestChoicePanel({ email, choose }: { email: string; choose: (c: GuestChoice | null) => void }) {
  return (
    <>
      <p className="small" style={{ margin: 0 }}>
        This device has study that isn't saved to any account, and <b>{email}</b> already has progress. What should happen to this device's study?
      </p>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button className="primary" onClick={() => choose('merge')} data-testid="guest-merge">
          Add it to my account
        </button>
        <button onClick={() => choose('discard')} data-testid="guest-discard">
          It isn't mine: use only my account's progress
        </button>
        <button onClick={() => choose(null)}>Cancel</button>
      </div>
      <div className="small muted">
        "Use only my account's progress" removes this device's study (export it first from <b>Your progress</b> if anyone wants to keep it).
      </div>
    </>
  )
}

function SignedOut({ askGuest, welcome }: { askGuest: (email: string) => Promise<GuestChoice | null>; welcome: boolean }) {
  const st = useSyncStatus()
  const owner = deviceOwner()
  const remembered = owner?.email ?? lastEmail()
  const [tab, setTab] = useState<'in' | 'up'>(welcome && !remembered ? 'up' : 'in')
  const [email, setEmail] = useState(remembered)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const mounted = useRef(true)
  useEffect(() => () => void (mounted.current = false), [])

  const run = async (f: () => Promise<void>) => {
    setBusy(true)
    setErr(null)
    setInfo(null)
    clearNotice()
    try {
      await f()
    } catch (e) {
      if (mounted.current) setErr(errorText(e))
    } finally {
      if (mounted.current) setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(async () => {
      rememberEmail(email)
      if (tab === 'in') await signIn(email, password, askGuest)
      else if ((await createAccount(email, password, askGuest)) === 'confirm-email') {
        setInfo(`Almost done: we sent a link to ${email.trim()}. Open it to confirm your email, then sign in here.`)
        setTab('in')
      }
      if (mounted.current) setPassword('')
    })
  }

  const otherOwner = owner && email.trim() && owner.email.toLowerCase() !== email.trim().toLowerCase()

  return (
    <>
      <p className="muted small" style={{ margin: 0 }}>
        {welcome
          ? 'Sign in to start learning. Your progress is saved to your account, so you can pick up where you left off on any computer or phone.'
          : 'Sign in to save your progress to your account and pick up where you left off on any computer or phone.'}
      </p>
      {owner && st.message && <div className="small" style={errStyle}>{st.message}</div>}
      <div className="row">
        <button className={tab === 'in' ? 'active' : ''} onClick={() => (setTab('in'), setErr(null))} data-testid="tab-sign-in">
          Sign in
        </button>
        <button className={tab === 'up' ? 'active' : ''} onClick={() => (setTab('up'), setErr(null))} data-testid="tab-sign-up">
          Create account
        </button>
        <span className="free-badge" data-testid="free-badge">
          It's free!
        </span>
      </div>
      <form className="col" onSubmit={submit} style={{ gap: 8 }}>
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={fieldStyle}
          data-testid="account-email"
        />
        <input
          type="password"
          name="password"
          autoComplete={tab === 'in' ? 'current-password' : 'new-password'}
          placeholder={tab === 'in' ? 'Password' : `Password (at least ${MIN_PASSWORD} characters)`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={fieldStyle}
          data-testid="account-password"
        />
        {otherOwner && (
          <div className="small" style={{ color: 'var(--warn)' }}>
            The progress on this device belongs to {owner.email}. Signing in as someone else replaces it with that account's progress.
          </div>
        )}
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button className="primary" type="submit" disabled={busy || !email.trim() || !password} data-testid="account-submit">
            {busy ? 'Please wait…' : tab === 'in' ? 'Sign in' : 'Create my free account'}
          </button>
          {tab === 'in' && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (!email.trim()) throw new Error('Enter your email above first.')
                  await requestPasswordReset(email)
                  setInfo(`If ${email.trim()} has an account, we sent it a link to choose a new password.`)
                })
              }
            >
              Forgot password?
            </button>
          )}
        </div>
      </form>
      {err && <div className="small" style={errStyle} data-testid="account-error">{err}</div>}
      {info && <div className="small" style={{ color: 'var(--good)' }}>{info}</div>}
      <div className="small muted">Your password is sent only to the account server and is never stored on this device.</div>
    </>
  )
}

function SignedIn() {
  const st = useSyncStatus()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [pwOpen, setPwOpen] = useState(false)
  const [pw, setPw] = useState('')

  const run = async (f: () => Promise<void>) => {
    setBusy(true)
    setErr(null)
    setInfo(null)
    try {
      await f()
    } catch (e) {
      setErr(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const doSignOut = () =>
    run(async () => {
      if (!confirm('Sign out? Your progress is saved to your account and removed from this device, ready for the next person.')) return
      try {
        await signOut()
      } catch (e) {
        if (!(e instanceof UnsyncedStudyError)) throw e
        if (confirm(`${e.message}\n\nSign out anyway? Study since the last sync will be lost.`)) await signOut(true)
      }
    })

  return (
    <>
      <div className="small" data-testid="account-signed-in">
        Signed in as <b>{st.email}</b>.
      </div>
      <div className="small">
        {st.state === 'syncing' ? 'Syncing…' : `Last synced ${ago(st.lastSync)}.`}
        {st.message && <span style={st.state === 'error' ? errStyle : undefined} className={st.state === 'error' ? undefined : 'muted'}> {st.message}</span>}
      </div>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button onClick={() => syncNow()} disabled={busy || st.state === 'syncing'}>
          Sync now
        </button>
        <button onClick={() => (setPwOpen((o) => !o), setErr(null))} disabled={busy}>
          Change password
        </button>
        <button onClick={doSignOut} disabled={busy} data-testid="account-sign-out">
          Sign out
        </button>
      </div>
      {pwOpen && (
        <form
          className="row"
          style={{ flexWrap: 'wrap' }}
          onSubmit={(e) => {
            e.preventDefault()
            run(async () => {
              await changePassword(pw)
              setPw('')
              setPwOpen(false)
              setInfo('Password changed.')
            })
          }}
        >
          <input
            type="password"
            autoComplete="new-password"
            placeholder={`New password (at least ${MIN_PASSWORD} characters)`}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            style={fieldStyle}
          />
          <button className="primary" type="submit" disabled={busy || !pw}>
            Save
          </button>
        </form>
      )}
      {err && <div className="small" style={errStyle}>{err}</div>}
      {info && <div className="small" style={{ color: 'var(--good)' }}>{info}</div>}
      <div className="small muted">
        Syncs when the app opens, about 20 seconds after you study, when you switch away or come back, and every 5 minutes. Study from every
        device you sign in on is combined; nothing is overwritten.
      </div>
      <div>
        <button
          className="small"
          disabled={busy}
          style={{ color: 'var(--bad)' }}
          onClick={() =>
            run(async () => {
              if (!confirm(`Delete the account ${st.email} and all progress saved in it? This cannot be undone. This device keeps its progress.`)) return
              await deleteAccount()
            })
          }
        >
          Delete account…
        </button>
      </div>
    </>
  )
}

function ResetPassword({ email, askGuest }: { email: string; askGuest: (email: string) => Promise<GuestChoice | null> }) {
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  return (
    <form
      className="col"
      style={{ gap: 8 }}
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setErr(null)
        try {
          await completePasswordReset(pw, askGuest)
        } catch (x) {
          setErr(errorText(x))
          setBusy(false)
        }
      }}
    >
      <div className="small">
        Choose a new password for <b>{email}</b>.
      </div>
      {/* lets password managers save the new password under the right email */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <input
        type="password"
        autoComplete="new-password"
        placeholder={`New password (at least ${MIN_PASSWORD} characters)`}
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        style={fieldStyle}
        data-testid="reset-password"
      />
      <div className="row">
        <button className="primary" type="submit" disabled={busy || !pw}>
          {busy ? 'Saving…' : 'Save and sign in'}
        </button>
        <button type="button" onClick={cancelPasswordReset} disabled={busy}>
          Cancel
        </button>
      </div>
      {err && <div className="small" style={errStyle}>{err}</div>}
    </form>
  )
}
