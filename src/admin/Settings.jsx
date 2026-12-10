import { useEffect, useState } from 'react'
import { supabase, DEFAULT_SITE } from '../supabase'

export default function Settings() {
  const [f, setF] = useState(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('settings').select('value').eq('key', 'site').maybeSingle()
      const v = { ...DEFAULT_SITE, ...(data?.value || {}) }
      setF({ ...v, phonesText: v.phones.join('\n'), linesText: v.lines.join('\n') })
    })()
  }, [])

  if (!f) return <p className="muted">ခဏစောင့်ပါ…</p>
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setMsg('') }
  const lines = (t) => t.split('\n').map((s) => s.trim()).filter(Boolean)

  async function save() {
    const value = {
      company: f.company, tagline: f.tagline, notice: f.notice,
      phones: lines(f.phonesText), lines: lines(f.linesText),
    }
    const { error } = await supabase.from('settings').upsert({ key: 'site', value })
    setMsg(error ? 'သိမ်း၍မရပါ' : 'သိမ်းပြီးပါပြီ')
  }

  return (
    <div className="card edit">
      <label className="fld"><span>ကုမ္ပဏီအမည်</span>
        <input value={f.company} onChange={(e) => set('company', e.target.value)} />
      </label>
      <label className="fld"><span>အောက်ခြေစာသား</span>
        <input value={f.tagline} onChange={(e) => set('tagline', e.target.value)} />
      </label>
      <label className="fld"><span>အသိပေးချက် (ထိပ်ဆုံးမှာ ပြမည်၊ မလိုရင် ဗလာထား)</span>
        <textarea rows={2} value={f.notice} onChange={(e) => set('notice', e.target.value)} />
      </label>
      <div className="two">
        <label className="fld"><span>ဖုန်းနံပါတ်များ (တစ်ကြောင်းကို တစ်ခု)</span>
          <textarea rows={3} value={f.phonesText} onChange={(e) => set('phonesText', e.target.value)} />
        </label>
        <label className="fld"><span>Line ID များ (တစ်ကြောင်းကို တစ်ခု)</span>
          <textarea rows={3} value={f.linesText} onChange={(e) => set('linesText', e.target.value)} />
        </label>
      </div>
      <div className="row">
        <button className="btn small" onClick={save}>သိမ်းမည်</button>
        {msg && <span className="muted small">{msg}</span>}
      </div>
    </div>
  )
}
