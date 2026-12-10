-- MFA + Web Push — Supabase SQL Editor မှာ တစ်ခါ Run ပါ (ထပ် Run လည်းရ)

-- 1) Admin လုပ်ခွင့်ကို MFA ကုဒ်ဝင်ပြီးသူ (aal2) သာ ပေးမည်
drop policy if exists "admin services" on services;
create policy "admin services" on services for all to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2') with check ((select auth.jwt()->>'aal') = 'aal2');

drop policy if exists "admin fields" on form_fields;
create policy "admin fields" on form_fields for all to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2') with check ((select auth.jwt()->>'aal') = 'aal2');

drop policy if exists "admin settings" on settings;
create policy "admin settings" on settings for all to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2') with check ((select auth.jwt()->>'aal') = 'aal2');

drop policy if exists "admin read requests" on requests;
create policy "admin read requests" on requests for select to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2');

drop policy if exists "admin update requests" on requests;
create policy "admin update requests" on requests for update to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2') with check ((select auth.jwt()->>'aal') = 'aal2');

drop policy if exists "admin delete requests" on requests;
create policy "admin delete requests" on requests for delete to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2');

drop policy if exists "admin read files" on storage.objects;
create policy "admin read files" on storage.objects for select to authenticated
  using (bucket_id = 'uploads' and (select auth.jwt()->>'aal') = 'aal2');

drop policy if exists "admin delete files" on storage.objects;
create policy "admin delete files" on storage.objects for delete to authenticated
  using (bucket_id = 'uploads' and (select auth.jwt()->>'aal') = 'aal2');

-- 2) Push subscription သိမ်းမည့် table
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table push_subscriptions enable row level security;

drop policy if exists "admin push" on push_subscriptions;
create policy "admin push" on push_subscriptions for all to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2') with check ((select auth.jwt()->>'aal') = 'aal2');

grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- 3) Admin စာရင်းကို ချက်ချင်း auto-refresh ဖြစ်စေရန် (Realtime)
do $$ begin
  alter publication supabase_realtime add table public.requests;
exception when duplicate_object then null;
end $$;
