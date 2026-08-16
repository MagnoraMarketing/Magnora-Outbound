-- Row Level Security — every user may only ever see/modify their own data.

alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.leads enable row level security;
alter table public.calls enable row level security;
alter table public.callbacks enable row level security;
alter table public.activities enable row level security;

-- profiles ---------------------------------------------------------------

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = user_id);

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = user_id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- campaigns ----------------------------------------------------------------

create policy "campaigns_select_own" on public.campaigns
  for select using (auth.uid() = user_id);

create policy "campaigns_insert_own" on public.campaigns
  for insert with check (auth.uid() = user_id);

create policy "campaigns_update_own" on public.campaigns
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "campaigns_delete_own" on public.campaigns
  for delete using (auth.uid() = user_id);

-- leads ----------------------------------------------------------------------

create policy "leads_select_own" on public.leads
  for select using (auth.uid() = user_id);

create policy "leads_insert_own" on public.leads
  for insert with check (auth.uid() = user_id);

create policy "leads_update_own" on public.leads
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "leads_delete_own" on public.leads
  for delete using (auth.uid() = user_id);

-- calls ------------------------------------------------------------------

create policy "calls_select_own" on public.calls
  for select using (auth.uid() = user_id);

create policy "calls_insert_own" on public.calls
  for insert with check (auth.uid() = user_id);

create policy "calls_update_own" on public.calls
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- callbacks ------------------------------------------------------------------

create policy "callbacks_select_own" on public.callbacks
  for select using (auth.uid() = user_id);

create policy "callbacks_insert_own" on public.callbacks
  for insert with check (auth.uid() = user_id);

create policy "callbacks_update_own" on public.callbacks
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "callbacks_delete_own" on public.callbacks
  for delete using (auth.uid() = user_id);

-- activities -------------------------------------------------------------

create policy "activities_select_own" on public.activities
  for select using (auth.uid() = user_id);

create policy "activities_insert_own" on public.activities
  for insert with check (auth.uid() = user_id);
