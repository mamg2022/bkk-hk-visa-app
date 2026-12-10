import { useEffect, useRef, useState } from 'react'
import { supabase, DEFAULT_SITE, isFileType } from './supabase'

const MAX_MB = 10

export default function Home() {
  const [services, setServices] = useState([])
  const [fields, setFields] = useState([])
  const [site, setSite] = useState(DEFAULT_SITE)
  const [sel, setSel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [done, setDone] = useState(false)
  const formRef = useRef(null)

  useEffect(() => {
    (async () => {
      const [s, f, st] = await Promise.all([
        supabase.from('services').select('*').eq('active', true).order('sort'),
        supabase.from('form_fields').select('*').eq('enabled', true).order('sort'),
        supabase.from('settings').select('value').eq('key', 'site').maybeSingle(),
      ])
      if (s.error || f.error) setLoadErr((s.error || f.error).message)
      setServices(s.data || [])
      setFields(f.data || [])
      if (st.data) setSite({ ...DEFAULT_SITE, ...st.data.value })
      setLoading(false)
    })()
  }, [])

  const choose = (s) => {
    setSel(s)
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  return (
    <div className="user">
      <div className="frame">
        <div className="company-bar">{site.company}</div>

        <header className="hero">
          <h1>ဝန်ဆောင်မှုများ</h1>
          {site.notice && <p className="notice">{site.notice}</p>}
        </header>

        {done ? (
          <Done site={site} onAgain={() => { setDone(false); setSel(null) }} />
        ) : (
          <>
            <section className="svc-list" role="radiogroup" aria-label="ဝန်ဆောင်မှု ရွေးချယ်ရန်">
              {loading && <p className="muted pad">ခဏစောင့်ပါ…</p>}
              {loadErr && <p className="error pad">ဒေတာဖတ်၍မရပါ။ Supabase ချိတ်ဆက်မှုကို စစ်ပါ။<br /><small>{loadErr}</small></p>}
              {services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={sel?.id === s.id}
                  className={'svc' + (sel?.id === s.id ? ' on' : '')}
                  onClick={() => choose(s)}
                >
                  <span className="ring" aria-hidden="true" />
                  <span className="svc-body">
                    <span className="svc-title">{s.title}</span>
                    {s.description && <span className="svc-desc">{s.description}</span>}
                    {s.price && <span className="svc-price">{s.price}</span>}
                  </span>
                </button>
              ))}
            </section>

            <div ref={formRef}>
              {sel ? (
                <RequestForm service={sel} fields={fields} onDone={() => setDone(true)} />
              ) : (
                !loading && services.length > 0 && <p className="hint">လိုအပ်သည့် ဝန်ဆောင်မှုကို ရွေးပါ</p>
              )}
            </div>
          </>
        )}

        <Contact site={site} />
        <p className="thanks">{site.tagline}</p>
      </div>
      <a className="admin-link" href="#/admin">Admin</a>
    </div>
  )
}

function RequestForm({ service, fields, onDone }) {
  const list = fields.filter(
    (f) => !f.service_ids || f.service_ids.length === 0 || f.service_ids.includes(service.id)
  )
  const [vals, setVals] = useState({})
  const [files, setFiles] = useState({})
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => { setVals({}); setFiles({}); setErr('') }, [service.id])

  const setVal = (k, v) => setVals((p) => ({ ...p, [k]: v }))

  const pickFiles = (f, fileList) => {
    const arr = Array.from(fileList || [])
    if (arr.some((x) => x.size > MAX_MB * 1024 * 1024)) {
      setErr(`ဖိုင်တစ်ခုချင်းစီ ${MAX_MB}MB ထက် မကျော်ရပါ`)
      return
    }
    setErr('')
    setFiles((p) => ({ ...p, [f.key]: arr }))
  }

  async function submit(e) {
    e.preventDefault()
    setErr('')
    for (const f of list) {
      if (!f.required) continue
      const filled = isFileType(f.type)
        ? (files[f.key] || []).length > 0
        : String(vals[f.key] ?? '').trim() !== ''
      if (!filled) return setErr(`"${f.label}" ကို ဖြည့်ပေးပါ`)
    }
    setBusy(true)
    try {
      const id = crypto.randomUUID()
      const fileOut = []
      for (const f of list.filter((x) => isFileType(x.type))) {
        const paths = []
        for (const [i, file] of (files[f.key] || []).entries()) {
          const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'
          const path = `${id}/${f.key}-${i + 1}.${ext}`
          const { error } = await supabase.storage
            .from('uploads')
            .upload(path, file, { contentType: file.type || undefined })
          if (error) throw error
          paths.push(path)
        }
        if (paths.length) fileOut.push({ key: f.key, label: f.label, paths })
      }
      const answers = list
        .filter((f) => !isFileType(f.type))
        .map((f) => ({ key: f.key, label: f.label, value: vals[f.key] ?? '' }))
        .filter((a) => String(a.value).trim() !== '')

      const { error } = await supabase.from('requests').insert({
        id,
        service_id: service.id,
        service_title: service.title,
        answers,
        files: fileOut,
      })
      if (error) throw error
      onDone()
    } catch (ex) {
      console.error(ex)
      setErr('ပို့၍မရပါ။ အင်တာနက်ကို စစ်ပြီး ထပ်ကြိုးစားပါ။')
    }
    setBusy(false)
  }

  return (
    <form className="req" onSubmit={submit} noValidate>
      <h2>တောင်းဆိုမှု ပို့ရန်</h2>
      <p className="chosen">{service.title}</p>

      {list.map((f) => (
        <label className="fld" key={f.key}>
          <span className="fld-label">
            {f.label}
            {f.required && <b className="req-mark" aria-label="မဖြစ်မနေ"> *</b>}
          </span>

          {f.type === 'textarea' && (
            <textarea rows={3} value={vals[f.key] || ''} onChange={(e) => setVal(f.key, e.target.value)} />
          )}
          {f.type === 'select' && (
            <select value={vals[f.key] || ''} onChange={(e) => setVal(f.key, e.target.value)}>
              <option value="">ရွေးပါ</option>
              {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          )}
          {['text', 'tel', 'number', 'date'].includes(f.type) && (
            <input
              type={f.type}
              inputMode={f.type === 'tel' ? 'tel' : undefined}
              value={vals[f.key] || ''}
              onChange={(e) => setVal(f.key, e.target.value)}
            />
          )}
          {isFileType(f.type) && (
            <>
              <input
                type="file"
                multiple
                accept={f.type === 'image' ? 'image/*' : 'image/*,application/pdf'}
                onChange={(e) => pickFiles(f, e.target.files)}
              />
              {(files[f.key] || []).length > 0 && (
                <span className="muted small">ရွေးထားသည့်ဖိုင် {(files[f.key] || []).length} ခု</span>
              )}
            </>
          )}
        </label>
      ))}

      {err && <p className="error" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'ပို့နေပါသည်…' : 'တောင်းဆိုမှု ပို့မည်'}</button>
    </form>
  )
}

function Done({ site, onAgain }) {
  return (
    <section className="done">
      <h2>လက်ခံရရှိပါပြီ</h2>
      <p>သင့်တောင်းဆိုမှုကို ပို့ပြီးပါပြီ။ ကျွန်ုပ်တို့ မကြာမီ ဆက်သွယ်ပေးပါမည်။</p>
      <p className="muted">အမြန်ဆက်သွယ်လိုပါက အောက်ပါ ဖုန်း / Line သို့ ဆက်သွယ်နိုင်ပါသည်။</p>
      <button className="btn ghost" onClick={onAgain}>နောက်ထပ် တောင်းဆိုမည်</button>
    </section>
  )
}

function Contact({ site }) {
  return (
    <section className="contact" aria-label="ဆက်သွယ်ရန်">
      <h2>ဆက်သွယ်ရန်</h2>
      <div className="grid">
        {site.phones.map((p) => (
          <a key={p} className="chip" href={`tel:${p.replace(/[^0-9+]/g, '')}`}>☎ {p}</a>
        ))}
        {site.lines.map((l) => (
          <a key={l} className="chip" href={`https://line.me/ti/p/~${l}`} target="_blank" rel="noreferrer">
            Line ID - {l}
          </a>
        ))}
      </div>
      <p className="muted small center">ဆက်သွယ်မေးမြန်းနိုင်ပါသည်</p>
    </section>
  )
}
