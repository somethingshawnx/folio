-- ═══════════════════════════════════════════════════════════
-- Folio — Supabase Database Schema
-- Run this entire script in the Supabase SQL Editor
-- (Dashboard → SQL Editor → New query → paste → Run)
-- ═══════════════════════════════════════════════════════════

-- ── 1. Journals ──────────────────────────────────────────
create table if not exists public.journals (
  id          text        primary key,
  user_id     uuid        not null references auth.users(id) on delete cascade,
  name        text        not null,
  cover       text        default 'rose',
  created_at  bigint,
  updated_at  bigint
);

alter table public.journals enable row level security;

drop policy if exists "Users own their journals" on public.journals;
create policy "Users own their journals"
  on public.journals
  for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── 2. Events ────────────────────────────────────────────
create table if not exists public.events (
  id           text    primary key,
  user_id      uuid    not null references auth.users(id) on delete cascade,
  journal_id   text    references public.journals(id) on delete set null,
  title        text    not null default 'Untitled',
  description  text    default '',
  color        text    default 'rose',
  all_day      boolean default false,
  start_date   text,
  start_time   text    default '09:00',
  end_date     text,
  end_time     text    default '10:00',
  timezone     text    default 'UTC',
  repeat       text    default 'none',
  reminder     text    default 'none',
  created_at   bigint,
  updated_at   bigint
);

alter table public.events enable row level security;

drop policy if exists "Users own their events" on public.events;
create policy "Users own their events"
  on public.events
  for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── 3. Profiles ──────────────────────────────────────────
create table if not exists public.profiles (
  id            uuid        primary key references auth.users(id) on delete cascade,
  display_name  text,
  is_premium    boolean     default false,
  avatar_url    text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users own their profile" on public.profiles;
create policy "Users own their profile"
  on public.profiles
  for all
  using  (auth.uid() = id)
  with check (auth.uid() = id);

-- ── 4. Auto-create profile on sign-up ────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── 5. Helpful indexes ───────────────────────────────────
create index if not exists idx_events_user_id    on public.events(user_id);
create index if not exists idx_events_start_date on public.events(start_date);
create index if not exists idx_journals_user_id  on public.journals(user_id);
