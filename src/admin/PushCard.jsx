import { useEffect, useState } from 'react'
import { pushSupported, getSub, enablePush, disablePush } from '../push'

export default function PushCard() {
  const [state, setState] = useState('loading') // loading | unsupported | denied | off | on
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone

  useEffect(() => {
    (async () => {
      if (!pushSupported()) return setState('unsupported')
      if (Notification.permission === 'denied') return setState('denied')
      setState((await getSub()) ? 'on' : 'off')
    })()
  }, [])

  async function turnOn() {
    setBusy(true); setErr('')
    try { await enablePush(); setState('on') }
    catch (e) {
      if (Notification.permission === 'denied') setState('denied')
      else setErr('ဖွင့်၍မရပါ: ' + (e.message || e))
    }
    setBusy(false)
  }
  async function turnOff() {
    setBusy(true)
    try { await disablePush(); setState('off') } catch (e) { setErr(String(e.message || e)) }
    setBusy(false)
  }

  if (state === 'loading') return null

  return (
    <div className="card push">
      {state === 'on' && (
        <div className="row between">
          <span>🔔 ဒီစက်မှာ အသိပေးချက် ဖွင့်ထားပါသည်</span>
          <button className="btn small ghost" onClick={turnOff} disabled={busy}>ပိတ်မည်</button>
        </div>
      )}
      {state === 'off' && (
        <div className="row between">
          <span>တောင်းဆိုမှုအသစ်ဝင်တာနဲ့ ဖုန်း/ကွန်ပျူတာမှာ ချက်ချင်းသိရန်</span>
          <button className="btn small" onClick={turnOn} disabled={busy}>🔔 အသိပေးချက် ဖွင့်မည်</button>
        </div>
      )}
      {state === 'denied' && (
        <span>Browser မှာ Notification ကို ပိတ်ထားပါသည်။ လိပ်စာဘားဘေးက 🔒 ကိုနှိပ်ပြီး Notifications ကို "Allow" လုပ်ပါ။</span>
      )}
      {state === 'unsupported' && (
        <span>
          {ios && !standalone
            ? 'iPhone မှာ Safari ရဲ့ Share ခလုတ် → "Add to Home Screen" လုပ်ပြီး Home Screen ပေါ်က icon ကနေ ဖွင့်မှ အသိပေးချက် ရပါမယ်။'
            : 'ဒီ browser မှာ အသိပေးချက် မရပါ။ Chrome / Edge / Safari (Home Screen) ကို သုံးပါ။'}
        </span>
      )}
      {err && <p className="error">{err}</p>}
    </div>
  )
}
