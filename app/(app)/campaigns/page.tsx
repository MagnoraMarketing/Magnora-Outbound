import { Megaphone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { CampaignCard } from "@/components/campaigns/campaign-card";
import { CreateCampaignModal } from "@/components/campaigns/create-campaign-modal";
import { EmptyState } from "@/components/ui/empty-state";

export default async function CampaignsPage() {
  const supabase = await createClient();

  const [{ data: campaigns }, { data: stats }] = await Promise.all([
    supabase.from("campaigns").select("*").order("created_at", { ascending: false }),
    supabase.from("campaign_stats").select("*"),
  ]);

  const statsById = new Map((stats ?? []).map((s) => [s.campaign_id, s]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Campaigns</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Organize your leads into focused calling lists.</p>
        </div>
        <CreateCampaignModal />
      </div>

      {!campaigns || campaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="You don't have any campaigns yet."
          description="Create a campaign to start importing and calling leads."
          action={<CreateCampaignModal />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {campaigns.map((c) => {
            const s = statsById.get(c.id);
            return (
              <CampaignCard
                key={c.id}
                id={c.id}
                name={c.name}
                description={c.description}
                leadCount={Number(s?.lead_count ?? 0)}
                remainingLeads={Number(s?.remaining_leads ?? 0)}
                callsCompleted={Number(s?.calls_completed ?? 0)}
                createdAt={c.created_at}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
