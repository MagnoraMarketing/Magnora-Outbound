import { createClient } from "@/lib/supabase/server";
import { LeadsTable, type LeadRow } from "@/components/leads/leads-table";
import { LeadsFilters } from "@/components/leads/leads-filters";
import { Pagination } from "@/components/ui/pagination";
import type { LeadStatus } from "@/lib/types/database";

const PAGE_SIZE = 20;

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; campaign?: string; page?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const page = Math.max(1, Number(params.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const [{ data: campaigns }, { data: profile }] = await Promise.all([
    supabase.from("campaigns").select("id, name").order("name"),
    supabase.from("profiles").select("name, email").eq("user_id", user.id).single(),
  ]);

  let query = supabase
    .from("leads")
    .select("*, campaigns(id, name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.q) {
    const term = params.q.replace(/[%_]/g, "");
    query = query.or(
      `first_name.ilike.%${term}%,last_name.ilike.%${term}%,company.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%`
    );
  }
  if (params.status) query = query.eq("status", params.status as LeadStatus);
  if (params.campaign) query = query.eq("campaign_id", params.campaign);

  const { data: leads, count } = await query;

  const leadIds = (leads ?? []).map((l) => l.id);
  const { data: callbacks } = leadIds.length
    ? await supabase
        .from("callbacks")
        .select("lead_id, scheduled_at")
        .in("lead_id", leadIds)
        .eq("completed", false)
        .order("scheduled_at", { ascending: true })
    : { data: [] };

  const nextCallbackByLead = new Map<string, string>();
  for (const cb of callbacks ?? []) {
    if (!nextCallbackByLead.has(cb.lead_id)) nextCallbackByLead.set(cb.lead_id, cb.scheduled_at);
  }

  const assignedTo = profile?.name || profile?.email || "You";

  const rows: LeadRow[] = (leads ?? []).map((lead) => ({
    id: lead.id,
    first_name: lead.first_name,
    last_name: lead.last_name,
    company: lead.company,
    phone: lead.phone,
    email: lead.email,
    status: lead.status,
    last_called_at: lead.last_called_at,
    next_callback: nextCallbackByLead.get(lead.id) ?? null,
    campaign_id: lead.campaign_id,
    campaign_name: lead.campaigns?.name,
    assigned_to: assignedTo,
  }));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Leads</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">All leads across every campaign.</p>
      </div>

      <LeadsFilters campaigns={campaigns ?? []} />

      <LeadsTable leads={rows} showCampaign />

      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
