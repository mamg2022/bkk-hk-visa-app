import { supabase } from './supabase'

// Public VAPID key (လူတိုင်းမြင်လို့ရတဲ့ key ဖြစ်ပါတယ်)
const VAPID_PUBLIC = 'BKezjFSQ7sZyDQEtUtztcxQuKBBK4MXTNfAy-Mtnsu8DKB6Lpu7I6RMvvJkss2YkIuEwAZC0wuRNDJWzxV4xc80'

const toU8 = (b64) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export async function getSub() {
  const reg = await navigator.serviceWorker.getRegistration()
  return reg ? reg.pushManager.getSubscription() : null
}

export async function enablePush() {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('denied')
  const reg = await navigator.serviceWorker.register('./sw.js')
  await navigator.serviceWorker.ready
  const sub =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toU8(VAPID_PUBLIC) }))
  const j = sub.toJSON()
  const { data: u } = await supabase.auth.getUser()
  const { error } = await supabase.from('push_subscriptions').upsert(
    { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_id: u.user.id },
    { onConflict: 'endpoint' }
  )
  if (error) throw error
}

export async function disablePush() {
  const sub = await getSub()
  if (!sub) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe()
}
