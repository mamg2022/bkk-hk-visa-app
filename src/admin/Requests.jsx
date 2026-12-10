import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import PushCard from './PushCard'

const STATUS = {
  new: 'အသစ်',
  processing: 'လုပ်ဆောင်နေဆဲ',
  done: 'ပြီးစီး',
  cancelled: 'ပယ်ဖျက်',
}

const fmt = (d) => new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const isImg = (p) => /\.(jpe?g|png|gif|webp|heic)$/i.test(p)

export default function Requests() {
  const [rows, setRows] = useState([])
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const { data } = await supabase.from('requests').select('*').order('created_at', { ascending: false }).limit(300)
    setRows(data || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  // တောင်းဆိုမှုအသစ်ဝင်ရင် / အခြေအနေပြောင်းရင် စာရင်းကို ချက်ချင်း refresh
  useEffect(() => {
    const ch = supabase
      .channel('requests-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, () => load())
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [])

  const shown = filter === 'all' ? rows : rows.filter((r) => r.status === filter)
  const count = (s) => rows.filter((r) => r.status === s).length

  return (
    <div>
      <PushCard />
      <div className="filters">
        <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>အားလုံး ({rows.length})</button>
        {Object.entries(STATUS).map(([k, v]) => (
          <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{v} ({count(k)})</button>
        ))}
        <button className="ghost" onClick={load}>ပြန်လည်ရယူ</button>
      </div>

      {loading && <p className="muted">ခဏစောင့်ပါ…</p>}
      {!loading && shown.length === 0 && <p className="muted card">တောင်းဆိုမှု မရှိသေးပါ</p>}

      {shown.map((r) => {
        const name = r.answers?.find((a) => a.key === 'name')?.value
        const phone = r.answers?.find((a) => a.key === 'phone')?.value
        return (
          <button key={r.id} className="card row-card" onClick={() => setOpen(r)}>
            <span className={'badge ' + r.status}>{STATUS[r.status]}</span>
            <span className="rc-main">
              <strong>{name || 'အမည်မပါ'}</strong>
              {phone && <span className="muted"> · {phone}</span>}
              <span className="rc-sub">{r.service_title}</span>
            </span>
            <span className="muted small">{fmt(r.created_at)}</span>
          </button>
        )
      })}

      {open && <Detail row={open} onClose={() => setOpen(null)} onChanged={() => { setOpen(null); load() }} />}
    </div>
  )
}

function Detail({ row, onClose, onChanged }) {
  const [urls, setUrls] = useState({})
  const [status, setStatus] = useState(row.status)
  const [note, setNote] = useState(row.admin_note || '')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    (async () => {
      const out = {}
      for (const g of row.files || [])
        for (const p of g.paths) {
          const { data } = await supabase.storage.from('uploads').createSignedUrl(p, 3600)
          if (data) out[p] = data.signedUrl
        }
      setUrls(out)
    })()
  }, [row.id])

  async function save() {
    setBusy(true)
    await supabase.from('requests').update({ status, admin_note: note }).eq('id', row.id)
    setBusy(false)
    onChanged()
  }

  async function remove() {
    if (!window.confirm('ဤတောင်းဆိုမှုနှင့် ဖိုင်များကို ဖျက်မလား?')) return
    setBusy(true)
    const paths = (row.files || []).flatMap((g) => g.paths)
    if (paths.length) await supabase.storage.from('uploads').remove(paths)
    await supabase.from('requests').delete().eq('id', row.id)
    setBusy(false)
    onChanged()
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{row.service_title}</h2>
          <button className="btn small ghost" onClick={onClose}>ပိတ်မည်</button>
        </div>
        <p className="muted small">{fmt(row.created_at)}</p>

        <dl className="kv">
          {(row.answers || []).map((a) => (
            <div key={a.key}><dt>{a.label}</dt><dd>{a.value}</dd></div>
          ))}
        </dl>

        {(row.files || []).map((g) => (
          <div key={g.key} className="files">
            <h3>{g.label}</h3>
            <div className="thumbs">
              {g.paths.map((p) =>
                !urls[p] ? <span key={p} className="muted small">ဖတ်နေသည်…</span>
                : isImg(p) ? (
                  <a key={p} href={urls[p]} target="_blank" rel="noreferrer"><img src={urls[p]} alt={g.label} /></a>
                ) : (
                  <a key={p} className="chip" href={urls[p]} target="_blank" rel="noreferrer">ဖိုင်ဖွင့်ရန်</a>
                )
              )}
            </div>
          </div>
        ))}

        <label className="fld"><span>အခြေအနေ</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="fld"><span>Admin မှတ်ချက်</span>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        <div className="row">
          <button className="btn" onClick={save} disabled={busy}>သိမ်းမည်</button>
          <button className="btn danger" onClick={remove} disabled={busy}>ဖျက်မည်</button>
        </div>
      </div>
    </div>
  )
}
