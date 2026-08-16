-- Phone numbers purchased through Telnyx directly from the app (Settings →
-- Phone Numbers). Each row tracks a number this account owns and whether
-- it's the default outbound caller ID.

create type phone_number_status as enum ('pending', 'active', 'failed');

create table public.phone_numbers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  phone_number text not null unique,
  telnyx_phone_number_id text,
  telnyx_order_id text,
  connection_id text,
  status phone_number_status not null default 'pending',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index phone_numbers_user_id_idx on public.phone_numbers (user_id);

create trigger set_phone_numbers_updated_at
  before update on public.phone_numbers
  for each row execute function public.set_updated_at();

alter table public.phone_numbers enable row level security;

create policy "phone_numbers_select_own" on public.phone_numbers
  for select using (auth.uid() = user_id);

create policy "phone_numbers_insert_own" on public.phone_numbers
  for insert with check (auth.uid() = user_id);

create policy "phone_numbers_update_own" on public.phone_numbers
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "phone_numbers_delete_own" on public.phone_numbers
  for delete using (auth.uid() = user_id);
