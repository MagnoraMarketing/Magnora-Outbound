import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, Globe, Building2, Phone as PhoneIcon, CalendarClock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { LeadStatusSelect } from "@/components/leads/lead-status-select";
import { LeadNotes } from "@/components/leads/lead-notes";
import { CallHistory } from "@/components/leads/call-history";
import { EditLeadModal } from "@/components/leads/edit-lead-modal";
import { LeadActions } from "@/components/leads/lead-actions";
import { getFullName, getInitials, formatDateTime } from "@/lib/utils";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: lead } = await supabase.from("leads").select("*, campaigns(id, name)").eq("id", id).single();
  if (!lead) notFound();

  const [{ data: calls }, { data: nextCallback }] = await Promise.all([
    supabase.from("calls").select("*").eq("lead_id", id).order("created_at", { ascending: false }),
    supabase
      .from("callbacks")
      .select("*")
      .eq("lead_id", id)
      .eq("completed", false)
      .order("scheduled_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--surface-hover)] text-lg font-semibold text-[var(--foreground)]">
            {getInitials(lead.first_name, lead.last_name)}
          </span>
          <div>
            <p className="text-[13px] font-medium text-[var(--muted)]">
              <Link href="/leads" className="hover:text-[var(--foreground)]">
                Leads
              </Link>{" "}
              /{" "}
              <Link href={`/campaigns/${lead.campaign_id}`} className="hover:text-[var(--foreground)]">
                {lead.campaigns?.name ?? "Campaign"}
              </Link>
            </p>
            <h1 className="mt-0.5 text-xl font-semibold tracking-tight">{getFullName(lead.first_name, lead.last_name)}</h1>
            <div className="mt-1.5 flex items-center gap-2">
              <StatusBadge status={lead.status} />
              {lead.company && <span className="text-[13px] text-[var(--muted)]">{lead.company}</span>}
            </div>
          </div>
        </div>
        <LeadActions leadId={lead.id} campaignId={lead.campaign_id} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Contact information</CardTitle>
              <EditLeadModal lead={lead} />
            </CardHeader>
            <CardContent className="space-y-3">
              <InfoRow icon={Building2} label="Company" value={lead.company} />
              <InfoRow icon={PhoneIcon} label="Phone" value={lead.phone} />
              <InfoRow icon={Mail} label="Email" value={lead.email} />
              <InfoRow icon={Globe} label="Website" value={lead.website} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
            </CardHeader>
            <CardContent>
              <LeadStatusSelect leadId={lead.id} status={lead.status} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Next callback</CardTitle>
            </CardHeader>
            <CardContent>
              {nextCallback ? (
                <div className="flex items-start gap-2.5">
                  <CalendarClock className="mt-0.5 h-4 w-4 text-[var(--warning)]" />
                  <div>
                    <p className="text-[13.5px] font-medium text-[var(--foreground)]">
                      {formatDateTime(nextCallback.scheduled_at)}
                    </p>
                    {nextCallback.note && <p className="mt-0.5 text-[13px] text-[var(--muted)]">{nextCallback.note}</p>}
                  </div>
                </div>
              ) : (
                <p className="text-[13px] text-[var(--muted)]">No callback scheduled.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <LeadNotes leadId={lead.id} notes={lead.notes} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Call History</CardTitle>
            </CardHeader>
            <CardContent>
              <CallHistory calls={calls ?? []} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value: string | null;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
      <div className="min-w-0">
        <p className="text-[11px] text-[var(--muted-foreground)]">{label}</p>
        <p className="truncate text-[13.5px] text-[var(--foreground)]">{value || "—"}</p>
      </div>
    </div>
  );
}
