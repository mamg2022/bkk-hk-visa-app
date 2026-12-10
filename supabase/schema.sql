-- BKK H&K Passport Visa — Supabase schema
-- Supabase → SQL Editor ထဲမှာ တစ်ခါတည်း Run လုပ်ပါ

create extension if not exists pgcrypto;

-- ဝန်ဆောင်မှုများ
create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  price text,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz default now()
);

-- Admin က ပြင်လို့ရတဲ့ ဖောင်ကွက်များ (service_ids ဗလာ = ဝန်ဆောင်မှုအားလုံးမှာ ပြမယ်)
create table if not exists form_fields (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  label text not null,
  type text not null check (type in ('text','tel','textarea','number','date','select','image','file')),
  options text[] not null default '{}',
  required boolean not null default false,
  enabled boolean not null default true,
  service_ids uuid[],
  sort int not null default 0
);

-- Customer တောင်းဆိုမှုများ
create table if not exists requests (
  id uuid primary key default gen_random_uuid(),
  service_id uuid references services(id) on delete set null,
  service_title text,
  answers jsonb not null default '[]',   -- [{key,label,value}]
  files jsonb not null default '[]',     -- [{key,label,paths:[]}]
  status text not null default 'new' check (status in ('new','processing','done','cancelled')),
  admin_note text,
  created_at timestamptz not null default now()
);

-- ဆိုင်အချက်အလက် (ဖုန်း၊ Line)
create table if not exists settings (
  key text primary key,
  value jsonb not null
);

alter table services enable row level security;
alter table form_fields enable row level security;
alter table requests enable row level security;
alter table settings enable row level security;

-- လူတိုင်းဖတ်လို့ရ
drop policy if exists "read services" on services;
create policy "read services" on services for select to anon, authenticated using (true);
drop policy if exists "read fields" on form_fields;
create policy "read fields" on form_fields for select to anon, authenticated using (true);
drop policy if exists "read settings" on settings;
create policy "read settings" on settings for select to anon, authenticated using (true);

-- Admin (login ဝင်ထားသူ) သာ ပြင်လို့ရ
drop policy if exists "admin services" on services;
create policy "admin services" on services for all to authenticated using (true) with check (true);
drop policy if exists "admin fields" on form_fields;
create policy "admin fields" on form_fields for all to authenticated using (true) with check (true);
drop policy if exists "admin settings" on settings;
create policy "admin settings" on settings for all to authenticated using (true) with check (true);

-- Customer က တောင်းဆိုမှုပို့လို့ရ၊ ပြန်မဖတ်နိုင် / Admin သာ ဖတ်ရ၊ ပြင်ရ
drop policy if exists "send request" on requests;
create policy "send request" on requests for insert to anon, authenticated with check (status = 'new');
drop policy if exists "admin read requests" on requests;
create policy "admin read requests" on requests for select to authenticated using (true);
drop policy if exists "admin update requests" on requests;
create policy "admin update requests" on requests for update to authenticated using (true) with check (true);
drop policy if exists "admin delete requests" on requests;
create policy "admin delete requests" on requests for delete to authenticated using (true);

-- Passport / ကတ် ဓာတ်ပုံများ သိမ်းမယ့် private bucket
insert into storage.buckets (id, name, public) values ('uploads', 'uploads', false)
on conflict (id) do nothing;

drop policy if exists "upload files" on storage.objects;
create policy "upload files" on storage.objects for insert to anon, authenticated with check (bucket_id = 'uploads');
drop policy if exists "admin read files" on storage.objects;
create policy "admin read files" on storage.objects for select to authenticated using (bucket_id = 'uploads');
drop policy if exists "admin delete files" on storage.objects;
create policy "admin delete files" on storage.objects for delete to authenticated using (bucket_id = 'uploads');


-- Data API အသုံးပြုခွင့် (project အသစ်များတွင် ဤ grant မပါရင် "permission denied" ပေါ်နိုင်)
grant usage on schema public to anon, authenticated;
grant select on public.services, public.form_fields, public.settings to anon, authenticated;
grant insert, update, delete on public.services, public.form_fields, public.settings to authenticated;
grant insert on public.requests to anon;
grant select, insert, update, delete on public.requests to authenticated;

-- ===== စတင်ဒေတာ =====
insert into settings (key, value) values ('site', '{
  "company": "BKK H&K Passport Visa Company",
  "tagline": "ယုံကြည်စိတ်ချစွာ ဝန်ဆောင်မှုများကို ရယူနိုင်ပါသည်။",
  "phones": ["06-3317-1053", "081-662-7648"],
  "lines": ["htetkwinzaw007", "rain2799"],
  "notice": ""
}') on conflict (key) do nothing;

insert into services (title, sort)
select * from (values
  ('ထိုင်းနိုင်ငံ VISA အမျိုးမျိုး ပြုလုပ်ပေးခြင်း', 10),
  ('90 DAYS ပြုလုပ်ပေးခြင်း', 20),
  ('PASSPORT CI / PV မှ PJ ပြောင်းပေးခြင်း', 30),
  ('VISA နှင့် WORK PERMIT သက်တမ်းတိုးပေးခြင်း', 40),
  ('အလုပ်ပြောင်း၊အခန်းပြောင်း ကားငှါဝန်ဆောင်မှုပေးခြင်း', 50),
  ('ကား / ဆိုင်ကယ် ထိုင်းယာဥ်မောင်းလိုင်စင် ပြုလုပ်ပေးခြင်း', 60),
  ('မြန်မာနိုင်ငံ မှ ထိုင်းနိုင်ငံသို့ လာရောက်အလုပ်လုပ်ကိုင်ခြင်းသူများအတွက် လေယာဉ်/ကား များစီစဉ်ပေးခြင်း', 70),
  ('ထိုင်းနိုင်ငံ ပြည်တွင်းနှင့် ပြည်ပ ကားဝန်ဆောင်မှုများ', 80),
  ('လူသစ်၊ဘတ်သစ် စာရင်းပြုလုပ်ပေးခြင်း', 90)
) as v(title, sort)
where not exists (select 1 from services);

insert into form_fields (key, label, type, required, sort) values
  ('name', 'အမည်', 'text', true, 10),
  ('phone', 'ဖုန်းနံပါတ်', 'tel', true, 20),
  ('address', 'နေရပ်လိပ်စာ', 'textarea', false, 30),
  ('id_card', 'ကတ် / Passport ဓာတ်ပုံ', 'image', false, 40),
  ('documents', 'တင်ပြရမည့် စာရွက်စာတမ်းများ', 'file', false, 50)
on conflict (key) do nothing;
