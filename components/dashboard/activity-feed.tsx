import Link from "next/link";
import { Phone, Tag, StickyNote, CalendarClock, CalendarCheck, Upload, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { relativeTime } from "@/lib/utils";
import type { ActivityType } from "@/lib/types/database";
import { Activity as ActivityIcon } from "lucide-react";

const ICONS: Record<ActivityType, typeof Phone> = {
  call: Phone,
  status_change: Tag,
  note: StickyNote,
  callback_scheduled: CalendarClock,
  callback_completed: CalendarCheck,
  lead_imported: Upload,
  lead_created: UserPlus,
};

export interface ActivityFeedItem {
  id: string;
  type: ActivityType;
  description: string;
  created_at: string;
  lead_id: string;
  lead_name: string;
}

export function ActivityFeed({ items }: { items: ActivityFeedItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={ActivityIcon}
        title="No activity yet"
        description="Your calls, notes and status changes will show up here."
        className="border-none bg-transparent py-8"
      />
    );
  }

  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const Icon = ICONS[item.type];
        return (
          <li key={item.id}>
            <Link
              href={`/leads/${item.lead_id}`}
              className="flex items-start gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-[var(--surface-hover)]"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-hover)] text-[var(--muted)]">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] text-[var(--foreground)]">
                  <span className="font-medium">{item.lead_name}</span>{" "}
                  <span className="text-[var(--muted)]">{item.description}</span>
                </p>
              </div>
              <span className="shrink-0 text-[12px] text-[var(--muted-foreground)]">
                {relativeTime(item.created_at)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
