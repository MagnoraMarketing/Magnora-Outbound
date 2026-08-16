import Link from "next/link";
import { Phone, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDateTime } from "@/lib/utils";

export function CampaignCard({
  id,
  name,
  description,
  leadCount,
  remainingLeads,
  callsCompleted,
  createdAt,
}: {
  id: string;
  name: string;
  description: string | null;
  leadCount: number;
  remainingLeads: number;
  callsCompleted: number;
  createdAt: string;
}) {
  const dialed = leadCount - remainingLeads;
  const progress = leadCount > 0 ? (dialed / leadCount) * 100 : 0;

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/campaigns/${id}`} className="text-[15px] font-semibold text-[var(--foreground)] hover:text-[var(--primary)]">
            {name}
          </Link>
          {description && <p className="mt-1 line-clamp-2 text-[13px] text-[var(--muted)]">{description}</p>}
        </div>
      </div>

      <div className="mt-4 space-y-1.5">
        <div className="flex items-center justify-between text-[12.5px]">
          <span className="text-[var(--muted)]">Progress</span>
          <span className="font-medium text-[var(--foreground)]">{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-[var(--surface-subtle)] py-2">
          <p className="text-[15px] font-semibold text-[var(--foreground)]">{leadCount}</p>
          <p className="text-[11px] text-[var(--muted)]">Leads</p>
        </div>
        <div className="rounded-lg bg-[var(--surface-subtle)] py-2">
          <p className="text-[15px] font-semibold text-[var(--foreground)]">{callsCompleted}</p>
          <p className="text-[11px] text-[var(--muted)]">Calls</p>
        </div>
        <div className="rounded-lg bg-[var(--surface-subtle)] py-2">
          <p className="text-[15px] font-semibold text-[var(--foreground)]">{remainingLeads}</p>
          <p className="text-[11px] text-[var(--muted)]">Remaining</p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
        <span className="text-[12px] text-[var(--muted-foreground)]">Created {formatDateTime(createdAt)}</span>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="secondary">
            <Link href={`/campaigns/${id}`}>
              <Users className="h-3.5 w-3.5" />
              View
            </Link>
          </Button>
          <Button asChild size="sm" disabled={remainingLeads === 0}>
            <Link href={remainingLeads > 0 ? `/campaigns/${id}/dialer` : "#"}>
              <Phone className="h-3.5 w-3.5" />
              Start Dialer
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
