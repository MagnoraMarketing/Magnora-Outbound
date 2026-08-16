-- Rollup used by the campaigns list/detail screens.

create view public.campaign_stats as
select
  c.id as campaign_id,
  c.user_id,
  count(l.id) as lead_count,
  count(l.id) filter (where l.status not in ('sold', 'do_not_call')) as remaining_leads,
  (
    select count(*) from public.calls ca
    where ca.campaign_id = c.id and ca.status = 'completed'
  ) as calls_completed
from public.campaigns c
left join public.leads l on l.campaign_id = c.id
group by c.id, c.user_id;

alter view public.campaign_stats set (security_invoker = on);
