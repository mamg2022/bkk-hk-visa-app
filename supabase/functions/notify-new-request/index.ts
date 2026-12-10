// Supabase Edge Function — တောင်းဆိုမှုအသစ်ဝင်တာနဲ့ Admin စက်အားလုံးကို Web Push ပို့မည်
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT')!,
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!
)

Deno.serve(async (req) => {
  const payload = await req.json()
  if (payload.type !== 'INSERT') return new Response('skip')

  const r = payload.record
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { data: subs } = await supabase.from('push_subscriptions').select('*')
  const name = (r.answers || []).find((a: any) => a.key === 'name')?.value

  const body = JSON.stringify({
    title: 'တောင်းဆိုမှုအသစ်',
    body: `${name ?? 'Customer'} — ${r.service_title ?? ''}`,
    tag: r.id,
    url: './#/admin',
  })

  await Promise.all(
    (subs ?? []).map(async (s: any) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body
        )
      } catch (e: any) {
        // စက်က subscription ကို ပယ်ဖျက်ထားရင် စာရင်းကဖယ်
        if (e.statusCode === 404 || e.statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('id', s.id)
        }
      }
    })
  )
  return new Response('ok')
})
