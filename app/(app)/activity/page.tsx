import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ActivityFeed, type ActivityFeedItem } from "@/components/dashboard/activity-feed";
import { getFullName } from "@/lib/utils";

export default async function ActivityPage() {
  const supabase = await createClient();

  const { data: activityRows } = await supabase
    .from("activities")
    .select("id, type, description, created_at, lead_id, leads(first_name, last_name)")
    .order("created_at", { ascending: false })
    .limit(50);

  const items: ActivityFeedItem[] = (activityRows ?? []).map((row) => {
    const lead = Array.isArray(row.leads) ? row.leads[0] : row.leads;
    return {
      id: row.id,
      type: row.type,
      description: row.description,
      created_at: row.created_at,
      lead_id: row.lead_id,
      lead_name: getFullName(lead?.first_name ?? null, lead?.last_name ?? null),
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Activity</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Everything happening across your leads, most recent first.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityFeed items={items} />
        </CardContent>
      </Card>
    </div>
  );
}
