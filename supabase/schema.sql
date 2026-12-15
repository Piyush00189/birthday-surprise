-- Run this in Supabase Dashboard > SQL Editor

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  wisher_name text not null,
  receiver_name text not null,
  dob date not null,
  message text not null,
  photo_url text,
  created_at timestamptz not null default now()
);

alter table public.wishes enable row level security;

-- Anyone with the link can read a wish, anyone can create one
create policy "Anyone can read wishes"
  on public.wishes for select using (true);

create policy "Anyone can create wishes"
  on public.wishes for insert with check (true);

-- Storage bucket for optional photos
insert into storage.buckets (id, name, public)
values ('wish-photos', 'wish-photos', true)
on conflict (id) do nothing;

create policy "Public read wish photos"
  on storage.objects for select using (bucket_id = 'wish-photos');

create policy "Anyone can upload wish photos"
  on storage.objects for insert with check (bucket_id = 'wish-photos');