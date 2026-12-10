import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import Requests from './Requests'
import Services from './Services'
import Fields from './Fields'
import Settings from './Settings'
import MfaGate from './MfaGate'

const TABS = [
  ['requests', 'တောင်းဆိုမှုများ'],
  ['services', 'ဝန်ဆောင်မှုများ'],
  ['fields', 'ဖောင်ကွက်များ'],
  ['settings', 'ဆက်တင်'],
]

export default function Admin() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="admin"><p className="pad">ခဏစောင့်ပါ…</p></div>
  if (!session) return <Login />
  return (
    <MfaGate key={session.user.id}>
      <Panel email={session.user.email} />
    </MfaGate>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setErr('အီးမေးလ် သို့မဟုတ် စကားဝှက် မမှန်ပါ')
    setBusy(false)
  }

  return (
    <div className="admin gate">
      <form className="card login" onSubmit={submit}>
        <h1>Admin ဝင်ရန်</h1>
        <label className="fld"><span>အီးမေးလ်</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        </label>
        <label className="fld"><span>စကားဝှက်</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {err && <p className="error">{err}</p>}
        <button className="btn wide" disabled={busy}>{busy ? 'ဝင်နေသည်…' : 'ဝင်မည်'}</button>
        <a className="back" href="#/">ဝဘ်ဆိုက်သို့ ပြန်သွားရန်</a>
      </form>
    </div>
  )
}

function Panel({ email }) {
  const [tab, setTab] = useState('requests')
  return (
    <div className="admin">
      <header className="admin-top">
        <div>
          <strong>BKK H&amp;K Admin</strong>
          <span className="muted small"> {email}</span>
        </div>
        <div className="row">
          <a className="link" href="#/">ဝဘ်ဆိုက်ကြည့်ရန်</a>
          <button className="btn small ghost" onClick={() => supabase.auth.signOut()}>ထွက်မည်</button>
        </div>
      </header>

      <nav className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </nav>

      <main className="admin-main">
        {tab === 'requests' && <Requests />}
        {tab === 'services' && <Services />}
        {tab === 'fields' && <Fields />}
        {tab === 'settings' && <Settings />}
      </main>
    </div>
  )
}
