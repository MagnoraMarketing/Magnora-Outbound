-- Dialer support functions: atomic "next eligible lead" locking so two
-- dialer sessions on the same campaign never grab the same lead at once.

-- A lead is eligible when: not sold / not do-not-call, not locked by an
-- active session (locks expire after 10 minutes), and has no pending
-- callback scheduled in the future. Leads with a due-or-overdue callback
-- are surfaced first, then brand-new leads, then oldest-first.

create or replace function public.get_next_eligible_lead(p_campaign_id uuid, p_user_id uuid)
returns setof public.leads
language plpgsql
security definer set search_path = public
as $$
declare
  v_lead_id uuid;
begin
  if p_user_id is distinct from auth.uid() then
    raise exception 'not authorized';
  end if;

  select l.id into v_lead_id
  from public.leads l
  where l.campaign_id = p_campaign_id
    and l.user_id = p_user_id
    and l.status not in ('sold', 'do_not_call')
    and (l.locked_by is null or l.locked_at < now() - interval '10 minutes')
    and not exists (
      select 1 from public.callbacks cb
      where cb.lead_id = l.id and cb.completed = false and cb.scheduled_at > now()
    )
  order by
    (exists (
      select 1 from public.callbacks cb
      where cb.lead_id = l.id and cb.completed = false and cb.scheduled_at <= now()
    )) desc,
    case when l.status = 'new' then 0 else 1 end,
    l.created_at asc
  for update of l skip locked
  limit 1;

  if v_lead_id is not null then
    update public.leads
    set locked_by = p_user_id, locked_at = now()
    where id = v_lead_id;
  end if;

  return query select * from public.leads where id = v_lead_id;
end;
$$;

-- Release a lead's dialer lock (called after an outcome is saved, or when
-- the salesperson leaves the dialer without completing a call).

create or replace function public.release_lead_lock(p_lead_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update public.leads
  set locked_by = null, locked_at = null
  where id = p_lead_id and user_id = auth.uid();
end;
$$;

-- Dashboard KPI rollup for "today" in the caller's own timezone-naive UTC day.

create or replace function public.get_dashboard_stats(p_user_id uuid)
returns table (
  calls_today bigint,
  connected_today bigint,
  answer_rate numeric,
  callbacks_today bigint,
  leads_remaining bigint,
  sales_today bigint
)
language sql
security definer set search_path = public
stable
as $$
  select
    (select count(*) from public.calls where user_id = p_user_id and created_at >= date_trunc('day', now())) as calls_today,
    (select count(*) from public.calls where user_id = p_user_id and created_at >= date_trunc('day', now()) and status = 'completed') as connected_today,
    (select case when count(*) filter (where created_at >= date_trunc('day', now())) = 0 then 0
      else round(100.0 * count(*) filter (where created_at >= date_trunc('day', now()) and status = 'completed') / count(*) filter (where created_at >= date_trunc('day', now())), 1)
      end
     from public.calls where user_id = p_user_id) as answer_rate,
    (select count(*) from public.callbacks where user_id = p_user_id and completed = false and scheduled_at >= date_trunc('day', now()) and scheduled_at < date_trunc('day', now()) + interval '1 day') as callbacks_today,
    (select count(*) from public.leads where user_id = p_user_id and status not in ('sold', 'do_not_call')) as leads_remaining,
    (select count(*) from public.calls where user_id = p_user_id and created_at >= date_trunc('day', now()) and outcome = 'sold') as sales_today;
$$;

grant execute on function public.get_next_eligible_lead(uuid, uuid) to authenticated;
grant execute on function public.release_lead_lock(uuid) to authenticated;
grant execute on function public.get_dashboard_stats(uuid) to authenticated;
