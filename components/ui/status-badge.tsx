import { LEAD_STATUS_LABEL, LEAD_STATUS_STYLE } from "@/lib/constants";
import type { LeadStatus } from "@/lib/types/database";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: LeadStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap",
        LEAD_STATUS_STYLE[status],
        className
      )}
    >
      {LEAD_STATUS_LABEL[status]}
    </span>
  );
}
