-- Magnora Outbound — initial schema
-- Enums, tables, indexes, triggers.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type lead_status as enum (
  'new',
  'in_progress',
  'interested',
  'callback',
  'no_answer',
  'busy',
  'not_interested',
  'wrong_number',
  'sold',
  'do_not_call'
);

create type call_status as enum (
  'queued',
  'initiated',
  'ringing',
  'in-progress',
  'completed',
  'busy',
  'failed',
  'no-answer',
  'canceled'
);

create type call_outcome as enum (
  'interested',
  'not_interested',
  'no_answer',
  'busy',
  'wrong_number',
  'callback',
  'sold',
  'do_not_call',
  'other'
);

create type activity_type as enum (
  'call',
  'status_change',
  'note',
  'callback_scheduled',
  'callback_completed',
  'lead_imported',
  'lead_created'
);

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  name text,
  email text,
  telnyx_phone_number text,
  default_campaign_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_default_campaign_id_fkey
  foreign key (default_campaign_id) references public.campaigns (id) on delete set null;

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  first_name text,
  last_name text,
  company text,
  phone text not null,
  email text,
  website text,
  status lead_status not null default 'new',
  notes text,
  locked_by uuid references auth.users (id) on delete set null,
  locked_at timestamptz,
  last_called_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.calls (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  phone_number text not null,
  -- Call Control ID of the agent leg (Telnyx calls the agent first).
  telnyx_call_control_id text,
  -- Call Control ID of the second leg, dialed to the lead once the agent answers.
  telnyx_leg_call_control_id text,
  status call_status not null default 'queued',
  outcome call_outcome,
  duration integer,
  notes text,
  started_at timestamptz,
  answered_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.callbacks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  scheduled_at timestamptz not null,
  note text,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  type activity_type not null,
  description text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index campaigns_user_id_idx on public.campaigns (user_id);

create index leads_campaign_id_idx on public.leads (campaign_id);
create index leads_user_id_idx on public.leads (user_id);
create index leads_status_idx on public.leads (status);
create index leads_phone_idx on public.leads (phone);
create index leads_campaign_status_idx on public.leads (campaign_id, status);
create unique index leads_campaign_phone_unique on public.leads (campaign_id, phone);

create index calls_lead_id_idx on public.calls (lead_id);
create index calls_campaign_id_idx on public.calls (campaign_id);
create index calls_user_id_idx on public.calls (user_id);
create index calls_telnyx_call_control_id_idx on public.calls (telnyx_call_control_id);
create index calls_created_at_idx on public.calls (created_at desc);

create index callbacks_lead_id_idx on public.callbacks (lead_id);
create index callbacks_user_id_idx on public.callbacks (user_id);
create index callbacks_scheduled_at_idx on public.callbacks (scheduled_at);
create index callbacks_pending_idx on public.callbacks (user_id, scheduled_at) where completed = false;

create index activities_lead_id_idx on public.activities (lead_id);
create index activities_user_id_idx on public.activities (user_id);
create index activities_created_at_idx on public.activities (created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger set_campaigns_updated_at
  before update on public.campaigns
  for each row execute function public.set_updated_at();

create trigger set_leads_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auto-create a profile row when a new auth user signs up.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (user_id, name, email)
  values (new.id, new.raw_user_meta_data ->> 'name', new.email)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
