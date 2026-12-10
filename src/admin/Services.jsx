import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export default function Services() {
  const [rows, setRows] = useState([])
  const load = async () => {
    const { data } = await supabase.from('services').select('*').order('sort')
    setRows(data || [])
  }
  useEffect(() => { load() }, [])

  const add = async () => {
    await supabase.from('services').insert({ title: 'ဝန်ဆောင်မှုအသစ်', sort: (rows.at(-1)?.sort ?? 0) + 10 })
    load()
  }

  return (
    <div>
      <div className="row between">
        <p className="muted">Customer စာမျက်နှာမှာ ပြမယ့် ဝန်ဆောင်မှုစာရင်း</p>
        <button className="btn small" onClick={add}>+ ဝန်ဆောင်မှု ထည့်ရန်</button>
      </div>
      {rows.map((r) => <ServiceRow key={r.id} row={r} onChanged={load} />)}
    </div>
  )
}

function ServiceRow({ row, onChanged }) {
  const [f, setF] = useState(row)
  const [msg, setMsg] = useState('')
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setMsg('') }

  async function save() {
    const { error } = await supabase.from('services').update({
      title: f.title, description: f.description || null, price: f.price || null,
      active: f.active, sort: Number(f.sort) || 0,
    }).eq('id', row.id)
    setMsg(error ? 'သိမ်း၍မရပါ' : 'သိမ်းပြီးပါပြီ')
    if (!error) onChanged()
  }
  async function remove() {
    if (!window.confirm('ဤဝန်ဆောင်မှုကို ဖျက်မလား? (ယခင်တောင်းဆိုမှုများ မပျက်ပါ)')) return
    await supabase.from('services').delete().eq('id', row.id)
    onChanged()
  }

  return (
    <div className={'card edit' + (f.active ? '' : ' off')}>
      <label className="fld"><span>ခေါင်းစဉ်</span>
        <input value={f.title} onChange={(e) => set('title', e.target.value)} />
      </label>
      <label className="fld"><span>အသေးစိတ် (မထည့်လည်းရ)</span>
        <textarea rows={2} value={f.description || ''} onChange={(e) => set('description', e.target.value)} />
      </label>
      <div className="two">
        <label className="fld"><span>ဈေးနှုန်း (ဥပမာ - 3,500 ဘတ်)</span>
          <input value={f.price || ''} onChange={(e) => set('price', e.target.value)} />
        </label>
        <label className="fld"><span>အစီအစဉ်နံပါတ်</span>
          <input type="number" value={f.sort} onChange={(e) => set('sort', e.target.value)} />
        </label>
      </div>
      <label className="check"><input type="checkbox" checked={f.active} onChange={(e) => set('active', e.target.checked)} /> Customer စာမျက်နှာမှာ ပြမည်</label>
      <div className="row">
        <button className="btn small" onClick={save}>သိမ်းမည်</button>
        <button className="btn small danger" onClick={remove}>ဖျက်မည်</button>
        {msg && <span className="muted small">{msg}</span>}
      </div>
    </div>
  )
}
