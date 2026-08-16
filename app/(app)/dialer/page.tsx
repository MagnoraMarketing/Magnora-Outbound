import Link from "next/link";
import { Phone, Megaphone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateCampaignModal } from "@/components/campaigns/create-campaign-modal";
import { Progress } from "@/components/ui/progress";

export default async function DialerPickerPage() {
  const supabase = await createClient();

  const [{ data: campaigns }, { data: stats }] = await Promise.all([
    supabase.from("campaigns").select("id, name").order("created_at", { ascending: false }),
    supabase.from("campaign_stats").select("*"),
  ]);

  const statsById = new Map((stats ?? []).map((s) => [s.campaign_id, s]));

  if (!campaigns || campaigns.length === 0) {
    return (
      <EmptyState
        icon={Megaphone}
        title="You don't have any campaigns yet."
        description="Create a campaign and import leads before you can start dialing."
        action={<CreateCampaignModal />}
      />
    );
  }

  const dialable = campaigns.filter((c) => Number(statsById.get(c.id)?.remaining_leads ?? 0) > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Dialer</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Pick a campaign to start calling.</p>
      </div>

      {dialable.length === 0 ? (
        <EmptyState
          icon={Phone}
          title="No leads ready to call."
          description="Every lead has been dialed, sold, or marked do-not-call. Import more leads to keep going."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {dialable.map((c) => {
            const s = statsById.get(c.id);
            const leadCount = Number(s?.lead_count ?? 0);
            const remaining = Number(s?.remaining_leads ?? 0);
            const progress = leadCount > 0 ? ((leadCount - remaining) / leadCount) * 100 : 0;
            return (
              <Card key={c.id} className="p-5">
                <p className="text-[15px] font-semibold text-[var(--foreground)]">{c.name}</p>
                <p className="mt-1 text-[13px] text-[var(--muted)]">{remaining} leads remaining</p>
                <div className="mt-3">
                  <Progress value={progress} />
                </div>
                <Button asChild className="mt-4 w-full">
                  <Link href={`/campaigns/${c.id}/dialer`}>
                    <Phone className="h-4 w-4" />
                    Start Dialer
                  </Link>
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
