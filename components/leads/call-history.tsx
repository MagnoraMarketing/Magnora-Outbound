import { Phone } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDuration, formatTime, isToday } from "@/lib/utils";
import { OUTCOME_TO_STATUS } from "@/lib/constants";
import type { Call } from "@/lib/types/database";

function dayLabel(iso: string) {
  const d = new Date(iso);
  if (isToday(iso)) return "Today";
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}

const CONNECTED_STATUSES = new Set(["completed", "in-progress"]);

export function CallHistory({ calls }: { calls: Call[] }) {
  if (calls.length === 0) {
    return (
      <EmptyState icon={Phone} title="No calls yet" description="Call history will appear here once you dial this lead." className="border-none bg-transparent py-8" />
    );
  }

  const groups = new Map<string, Call[]>();
  for (const call of calls) {
    const key = dayLabel(call.created_at);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(call);
  }

  return (
    <div className="space-y-5">
      {Array.from(groups.entries()).map(([label, group]) => (
        <div key={label}>
          <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">{label}</p>
          <ul className="space-y-3 border-l border-[var(--border)] pl-4">
            {group.map((call) => {
              const connected = CONNECTED_STATUSES.has(call.status);
              return (
                <li key={call.id} className="relative">
                  <span
                    className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${
                      connected ? "bg-[var(--success)]" : "bg-[var(--muted-foreground)]"
                    }`}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-[var(--foreground)]">{formatTime(call.started_at ?? call.created_at)}</span>
                    {call.outcome && <StatusBadge status={OUTCOME_TO_STATUS[call.outcome]} />}
                  </div>
                  <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                    {connected ? "Connected" : call.status === "no-answer" ? "No Answer" : call.status.replace(/-/g, " ")}
                    {connected && call.duration ? ` · Duration: ${formatDuration(call.duration)}` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
