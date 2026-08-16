import { Building2, Mail, Globe, Clock } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { getFullName, getInitials, relativeTime, formatPhoneDisplay } from "@/lib/utils";
import type { DialerLead } from "@/app/actions/dialer";

export function CurrentLeadCard({
  lead,
  lastActivityDescription,
  lastActivityAt,
}: {
  lead: DialerLead;
  lastActivityDescription: string | null;
  lastActivityAt: string | null;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--primary-subtle)] text-2xl font-semibold text-[var(--primary)]">
        {getInitials(lead.first_name, lead.last_name)}
      </span>
      <h2 className="mt-5 text-2xl font-semibold tracking-tight text-[var(--foreground)]">
        {getFullName(lead.first_name, lead.last_name)}
      </h2>
      {lead.company && (
        <p className="mt-1 flex items-center gap-1.5 text-[14px] text-[var(--muted)]">
          <Building2 className="h-3.5 w-3.5" />
          {lead.company}
        </p>
      )}

      <p className="mt-4 text-2xl font-semibold tabular-nums tracking-tight text-[var(--foreground)]">
        {formatPhoneDisplay(lead.phone)}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] text-[var(--muted)]">
        {lead.email && (
          <span className="flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5" /> {lead.email}
          </span>
        )}
        {lead.website && (
          <span className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5" /> {lead.website}
          </span>
        )}
      </div>

      <div className="mt-4">
        <StatusBadge status={lead.status} />
      </div>

      {lastActivityDescription && (
        <div className="mt-6 flex items-center gap-2 rounded-full bg-[var(--surface-subtle)] px-3.5 py-1.5 text-[12.5px] text-[var(--muted)]">
          <Clock className="h-3.5 w-3.5" />
          <span>{lastActivityDescription}</span>
          <span className="text-[var(--muted-foreground)]">· {relativeTime(lastActivityAt)}</span>
        </div>
      )}
    </div>
  );
}
