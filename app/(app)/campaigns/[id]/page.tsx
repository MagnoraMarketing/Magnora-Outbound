import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone, Upload, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LeadsTable, type LeadRow } from "@/components/leads/leads-table";
import { LeadsFilters } from "@/components/leads/leads-filters";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import type { LeadStatus } from "@/lib/types/database";

const PAGE_SIZE = 20;

export default async function CampaignDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: campaign } = await supabase.from("campaigns").select("*").eq("id", id).single();
  if (!campaign) notFound();

  const { data: statsRow } = await supabase.from("campaign_stats").select("*").eq("campaign_id", id).single();
  const { data: profile } = await supabase.from("profiles").select("name, email").eq("user_id", user.id).single();

  const page = Math.max(1, Number(sp.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("leads")
    .select("*", { count: "exact" })
    .eq("campaign_id", id)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (sp.q) {
    const term = sp.q.replace(/[%_]/g, "");
    query = query.or(
      `first_name.ilike.%${term}%,last_name.ilike.%${term}%,company.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%`
    );
  }
  if (sp.status) query = query.eq("status", sp.status as LeadStatus);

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
    assigned_to: assignedTo,
  }));

  const leadCount = Number(statsRow?.lead_count ?? 0);
  const remaining = Number(statsRow?.remaining_leads ?? 0);
  const callsCompleted = Number(statsRow?.calls_completed ?? 0);
  const dialed = leadCount - remaining;
  const progress = leadCount > 0 ? (dialed / leadCount) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[13px] font-medium text-[var(--muted)]">
            <Link href="/campaigns" className="hover:text-[var(--foreground)]">
              Campaigns
            </Link>{" "}
            / {campaign.name}
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">{campaign.name}</h1>
          {campaign.description && <p className="mt-1 text-sm text-[var(--muted)]">{campaign.description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button asChild variant="secondary">
            <Link href={`/campaigns/${id}/import`}>
              <Upload className="h-4 w-4" />
              Import Leads
            </Link>
          </Button>
          <Button asChild disabled={remaining === 0}>
            <Link href={remaining > 0 ? `/campaigns/${id}/dialer` : "#"}>
              <Phone className="h-4 w-4" />
              Start Dialer
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-[12px] text-[var(--muted)]">Total Leads</p>
          <p className="mt-1 text-xl font-semibold">{leadCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[12px] text-[var(--muted)]">Calls Completed</p>
          <p className="mt-1 text-xl font-semibold">{callsCompleted}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[12px] text-[var(--muted)]">Remaining</p>
          <p className="mt-1 text-xl font-semibold">{remaining}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[12px] text-[var(--muted)]">Progress</p>
          <p className="mt-1 text-xl font-semibold">{Math.round(progress)}%</p>
        </Card>
      </div>
      <Progress value={progress} />

      {leadCount === 0 ? (
        <EmptyState
          icon={Users}
          title="No leads in this campaign yet."
          description="Import a CSV to add leads to this campaign."
          action={
            <Button asChild>
              <Link href={`/campaigns/${id}/import`}>
                <Upload className="h-4 w-4" />
                Import Leads
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <LeadsFilters campaigns={[]} showCampaignFilter={false} />
          <LeadsTable leads={rows} />
          <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
        </div>
      )}
    </div>
  );
}
