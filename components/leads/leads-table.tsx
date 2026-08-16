import Link from "next/link";
import { Phone, Users } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { formatDateTime, getFullName, getInitials } from "@/lib/utils";
import type { LeadStatus } from "@/lib/types/database";

export interface LeadRow {
  id: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  phone: string;
  email: string | null;
  status: LeadStatus;
  last_called_at: string | null;
  next_callback: string | null;
  campaign_id: string;
  campaign_name?: string;
  assigned_to: string;
}

export function LeadsTable({
  leads,
  showCampaign = false,
}: {
  leads: LeadRow[];
  showCampaign?: boolean;
}) {
  if (leads.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No leads found"
        description="Try adjusting your filters, or import a CSV to add leads."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[12px] uppercase tracking-wide text-[var(--muted)]">
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Company</th>
              <th className="px-4 py-2.5 font-medium">Phone</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              {showCampaign && <th className="px-4 py-2.5 font-medium">Campaign</th>}
              <th className="px-4 py-2.5 font-medium">Last Call</th>
              <th className="px-4 py-2.5 font-medium">Next Callback</th>
              <th className="px-4 py-2.5 font-medium">Assigned To</th>
              <th className="px-4 py-2.5 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {leads.map((lead) => (
              <tr key={lead.id} className="group transition-colors hover:bg-[var(--surface-hover)]">
                <td className="px-4 py-3">
                  <Link href={`/leads/${lead.id}`} className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-hover)] text-[11px] font-semibold text-[var(--foreground)]">
                      {getInitials(lead.first_name, lead.last_name)}
                    </span>
                    <span className="font-medium text-[var(--foreground)] group-hover:text-[var(--primary)]">
                      {getFullName(lead.first_name, lead.last_name)}
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3 text-[var(--muted)]">{lead.company || "—"}</td>
                <td className="px-4 py-3 tabular-nums text-[var(--muted)]">{lead.phone}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={lead.status} />
                </td>
                {showCampaign && (
                  <td className="px-4 py-3 text-[var(--muted)]">{lead.campaign_name ?? "—"}</td>
                )}
                <td className="px-4 py-3 text-[var(--muted)]">{formatDateTime(lead.last_called_at) === "--" ? "Never" : formatDateTime(lead.last_called_at)}</td>
                <td className="px-4 py-3 text-[var(--muted)]">
                  {lead.next_callback ? formatDateTime(lead.next_callback) : "—"}
                </td>
                <td className="px-4 py-3 text-[var(--muted)]">{lead.assigned_to}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <Button asChild size="sm" variant="secondary">
                      <Link href={`/campaigns/${lead.campaign_id}/dialer?leadId=${lead.id}`}>
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </Link>
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
