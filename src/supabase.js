import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

export const DEFAULT_SITE = {
  company: 'BKK H&K Passport Visa Company',
  tagline: 'ယုံကြည်စိတ်ချစွာ ဝန်ဆောင်မှုများကို ရယူနိုင်ပါသည်။',
  phones: ['06-3317-1053', '081-662-7648'],
  lines: ['htetkwinzaw007', 'rain2799'],
  notice: '',
}

export const isFileType = (t) => t === 'image' || t === 'file'
