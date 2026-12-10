import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const TYPES = {
  text: 'စာတို',
  textarea: 'စာရှည်',
  tel: 'ဖုန်းနံပါတ်',
  number: 'ဂဏန်း',
  date: 'ရက်စွဲ',
  select: 'ရွေးချယ်စရာ',
  image: 'ဓာတ်ပုံ တင်ရန်',
  file: 'ဖိုင် / PDF တင်ရန်',
}

export default function Fields() {
  const [rows, setRows] = useState([])
  const [services, setServices] = useState([])

  const load = async () => {
    const [f, s] = await Promise.all([
      supabase.from('form_fields').select('*').order('sort'),
      supabase.from('services').select('id,title').order('sort'),
    ])
    setRows(f.data || [])
    setServices(s.data || [])
  }
  useEffect(() => { load() }, [])

  const add = async () => {
    await supabase.from('form_fields').insert({
      key: 'f_' + Math.random().toString(36).slice(2, 8),
      label: 'ကွက်အသစ်', type: 'text', sort: (rows.at(-1)?.sort ?? 0) + 10,
    })
    load()
  }

  return (
    <div>
      <div className="row between">
        <p className="muted">Customer ဖြည့်ရမယ့် ဖောင်ကွက်များကို ဒီမှာ ရွေး / ပြင်ပါ</p>
        <button className="btn small" onClick={add}>+ ကွက်ထည့်ရန်</button>
      </div>
      {rows.map((r) => <FieldRow key={r.id} row={r} services={services} onChanged={load} />)}
    </div>
  )
}

function FieldRow({ row, services, onChanged }) {
  const [f, setF] = useState({ ...row, optionsText: (row.options || []).join('\n') })
  const [msg, setMsg] = useState('')
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setMsg('') }

  const scoped = f.service_ids || []
  const toggleService = (id) =>
    set('service_ids', scoped.includes(id) ? scoped.filter((x) => x !== id) : [...scoped, id])

  async function save() {
    const options = f.type === 'select'
      ? f.optionsText.split('\n').map((s) => s.trim()).filter(Boolean)
      : []
    const { error } = await supabase.from('form_fields').update({
      label: f.label, type: f.type, options, required: f.required, enabled: f.enabled,
      service_ids: scoped.length ? scoped : null, sort: Number(f.sort) || 0,
    }).eq('id', row.id)
    setMsg(error ? 'သိမ်း၍မရပါ' : 'သိမ်းပြီးပါပြီ')
    if (!error) onChanged()
  }
  async function remove() {
    if (!window.confirm('ဤကွက်ကို ဖျက်မလား?')) return
    await supabase.from('form_fields').delete().eq('id', row.id)
    onChanged()
  }

  return (
    <div className={'card edit' + (f.enabled ? '' : ' off')}>
      <div className="two">
        <label className="fld"><span>ကွက်အမည်</span>
          <input value={f.label} onChange={(e) => set('label', e.target.value)} />
        </label>
        <label className="fld"><span>အမျိုးအစား</span>
          <select value={f.type} onChange={(e) => set('type', e.target.value)}>
            {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>

      {f.type === 'select' && (
        <label className="fld"><span>ရွေးချယ်စရာများ (တစ်ကြောင်းကို တစ်ခု)</span>
          <textarea rows={3} value={f.optionsText} onChange={(e) => set('optionsText', e.target.value)} />
        </label>
      )}

      <div className="checks">
        <label className="check"><input type="checkbox" checked={f.enabled} onChange={(e) => set('enabled', e.target.checked)} /> အသုံးပြုမည်</label>
        <label className="check"><input type="checkbox" checked={f.required} onChange={(e) => set('required', e.target.checked)} /> မဖြစ်မနေ ဖြည့်ရမည်</label>
        <label className="check small-in">အစီအစဉ်
          <input type="number" value={f.sort} onChange={(e) => set('sort', e.target.value)} />
        </label>
      </div>

      <details>
        <summary>ပြမည့်ဝန်ဆောင်မှု: {scoped.length ? `${scoped.length} ခုသာ` : 'အားလုံး'}</summary>
        <p className="muted small">မရွေးထားရင် ဝန်ဆောင်မှုအားလုံးမှာ ပြပါမယ်</p>
        {services.map((s) => (
          <label className="check" key={s.id}>
            <input type="checkbox" checked={scoped.includes(s.id)} onChange={() => toggleService(s.id)} /> {s.title}
          </label>
        ))}
      </details>

      <div className="row">
        <button className="btn small" onClick={save}>သိမ်းမည်</button>
        <button className="btn small danger" onClick={remove}>ဖျက်မည်</button>
        {msg && <span className="muted small">{msg}</span>}
      </div>
    </div>
  )
}
