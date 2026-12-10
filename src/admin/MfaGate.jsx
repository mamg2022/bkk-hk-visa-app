import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'

// Login ဝင်ပြီးနောက် Authenticator app (TOTP) ကုဒ်မရှိရင် Admin ကို မဖွင့်ပေးပါ
export default function MfaGate({ children }) {
  const [mode, setMode] = useState('loading')

  const check = async () => {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    if (data?.currentLevel === 'aal2') setMode('ok')
    else if (data?.nextLevel === 'aal2') setMode('verify')
    else setMode('enroll')
  }
  useEffect(() => { check() }, [])

  if (mode === 'loading') return <div className="admin"><p className="pad">ခဏစောင့်ပါ…</p></div>
  if (mode === 'ok') return children
  return (
    <div className="admin gate">
      <div className="card login">
        {mode === 'verify' ? <Verify onDone={check} /> : <Enroll onDone={check} />}
        <button type="button" className="btn ghost wide" onClick={() => supabase.auth.signOut()}>
          ထွက်မည်
        </button>
      </div>
    </div>
  )
}

function Verify({ onDone }) {
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function verify(c) {
    setBusy(true); setErr('')
    const { data: f } = await supabase.auth.mfa.listFactors()
    const factor = f?.totp?.[0]
    if (!factor) { setErr('Authenticator မတွေ့ပါ'); setBusy(false); return }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: c })
    if (error) { setErr('ကုဒ်မမှန်ပါ။ ထပ်ကြိုးစားပါ။'); setCode(''); setBusy(false); return }
    onDone()
  }
  const submit = (e) => { e.preventDefault(); if (code.length === 6 && !busy) verify(code) }
  const change = (v) => {
    const c = v.replace(/\D/g, '').slice(0, 6)
    setCode(c)
    if (c.length === 6 && !busy) verify(c) // ၆ လုံးပြည့်တာနဲ့ ကိုယ်တိုင်စစ်
  }

  return (
    <form onSubmit={submit}>
      <h1>ကုဒ်အတည်ပြုရန်</h1>
      <p className="muted">Authenticator app ထဲက ၆ လုံးကုဒ်ကို ထည့်ပါ</p>
      <label className="fld">
        <input className="code" value={code} onChange={(e) => change(e.target.value)} inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" maxLength={6} autoFocus required />
      </label>
      {err && <p className="error">{err}</p>}
      <button className="btn wide" disabled={busy || code.length < 6}>{busy ? 'စစ်နေသည်…' : 'အတည်ပြုမည်'}</button>
    </form>
  )
}

function Enroll({ onDone }) {
  const [info, setInfo] = useState(null)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    ;(async () => {
      const { data: f } = await supabase.auth.mfa.listFactors()
      for (const x of f?.all || []) if (x.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: x.id })
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Admin ' + Date.now() })
      if (error) return setErr('စတင်၍မရပါ: ' + error.message)
      setInfo({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret })
    })()
  }, [])

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: info.id, code: code.trim() })
    if (error) { setErr('ကုဒ်မမှန်ပါ။ ထပ်ကြိုးစားပါ။'); setBusy(false); return }
    onDone()
  }

  return (
    <form onSubmit={submit}>
      <h1>MFA တပ်ဆင်ရန်</h1>
      <p className="muted">
        ဖုန်းထဲမှာ Google Authenticator (သို့) Microsoft Authenticator ဖွင့်ပြီး ဒီ QR ကို scan ဖတ်ပါ။
      </p>
      {err && !info && <p className="error">{err}</p>}
      {info && (
        <>
          <img className="qr" src={info.qr} alt="MFA QR code" width="200" height="200" />
          <p className="muted small">Scan မရရင် ဒီကုဒ်ကို ကိုယ်တိုင်ထည့်ပါ</p>
          <p className="secret">{info.secret}</p>
          <label className="fld"><span>App ထဲမှာပေါ်တဲ့ ၆ လုံးကုဒ်</span>
            <input className="code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" maxLength={6} required />
          </label>
          {err && <p className="error">{err}</p>}
          <button className="btn wide" disabled={busy || code.length < 6}>{busy ? 'စစ်နေသည်…' : 'အတည်ပြုပြီး ဖွင့်မည်'}</button>
        </>
      )}
    </form>
  )
}
