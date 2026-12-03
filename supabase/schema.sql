-- Hattira workspace schema for Supabase (free tier).
-- Run this once in the Supabase SQL editor, then turn on
-- Authentication → Sign In / Providers → "Allow anonymous sign-ins".
--
-- Each visitor gets an anonymous user. Row-level security keeps every
-- restaurant and campaign visible only to the user who created it.

create table if not exists public.restaurants (
  id          text primary key,
  owner_id    uuid not null references auth.users (id) on delete cascade,
  name        text not null,
  data        jsonb not null,          -- full Restaurant object (menu, outlets, wallet…)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.campaigns (
  id             text primary key,
  restaurant_id  text not null references public.restaurants (id) on delete cascade,
  owner_id       uuid not null references auth.users (id) on delete cascade,
  title          text not null,
  status         text not null check (status in ('proposed', 'approved', 'running', 'completed', 'skipped')),
  total_budget   integer not null,
  spend          integer,                -- filled once the campaign has run
  orders         integer,
  data           jsonb not null,         -- full Campaign object (offer, targeting, creative, run)
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists restaurants_owner_idx on public.restaurants (owner_id, updated_at desc);
create index if not exists campaigns_restaurant_idx on public.campaigns (restaurant_id, created_at desc);

alter table public.restaurants enable row level security;
alter table public.campaigns   enable row level security;

drop policy if exists "owners manage their restaurants" on public.restaurants;
create policy "owners manage their restaurants" on public.restaurants
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "owners manage their campaigns" on public.campaigns;
create policy "owners manage their campaigns" on public.campaigns
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.restaurants r
      where r.id = restaurant_id and r.owner_id = (select auth.uid())
    )
  );

-- A read-only view that's handy when you write about results in a case study.
create or replace view public.campaign_results
with (security_invoker = true) as
select
  c.restaurant_id,
  c.title,
  c.status,
  c.total_budget,
  c.spend,
  c.orders,
  case when c.orders > 0 then round(c.spend::numeric / c.orders, 0) end as cost_per_order,
  c.created_at
from public.campaigns c;
