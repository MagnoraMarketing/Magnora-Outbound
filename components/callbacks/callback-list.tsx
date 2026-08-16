import Link from "next/link";
import { CalendarClock, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatTime, getFullName } from "@/lib/utils";
import { cn } from "@/lib/utils";

export interface CallbackListEntry {
  id: string;
  scheduled_at: string;
  note: string | null;
  lead_id: string;
  campaign_id: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  overdue?: boolean;
}

export function CallbackList({
  items,
  emptyLabel = "No callbacks scheduled for today.",
}: {
  items: CallbackListEntry[];
  emptyLabel?: string;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={CalendarClock}
        title={emptyLabel}
        className="border-none bg-transparent py-8"
      />
    );
  }

  return (
    <ul className="divide-y divide-[var(--border)]">
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-4 py-3">
          <div
            className={cn(
              "w-16 shrink-0 text-[13px] font-semibold tabular-nums",
              item.overdue ? "text-[var(--danger)]" : "text-[var(--foreground)]"
            )}
          >
            {formatTime(item.scheduled_at)}
          </div>
          <div className="min-w-0 flex-1">
            <Link href={`/leads/${item.lead_id}`} className="text-[13.5px] font-medium text-[var(--foreground)] hover:text-[var(--primary)]">
              {getFullName(item.first_name, item.last_name)}
            </Link>
            {item.company && <span className="ml-1.5 text-[13px] text-[var(--muted)]">{item.company}</span>}
            {item.note && <p className="truncate text-[12.5px] text-[var(--muted-foreground)]">{item.note}</p>}
          </div>
          <Button asChild size="sm" variant="secondary">
            <Link href={`/campaigns/${item.campaign_id}/dialer?leadId=${item.lead_id}`}>
              <Phone className="h-3.5 w-3.5" />
              Call now
            </Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}
