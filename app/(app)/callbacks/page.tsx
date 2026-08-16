import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CallbackList, type CallbackListEntry } from "@/components/callbacks/callback-list";
import { isToday } from "@/lib/utils";

export default async function CallbacksPage() {
  const supabase = await createClient();

  const { data: callbacks } = await supabase
    .from("callbacks")
    .select("id, scheduled_at, note, lead_id, campaign_id, leads(first_name, last_name, company)")
    .eq("completed", false)
    .order("scheduled_at", { ascending: true });

  const now = new Date();
  const mapRow = (row: NonNullable<typeof callbacks>[number]): CallbackListEntry => {
    const lead = Array.isArray(row.leads) ? row.leads[0] : row.leads;
    return {
      id: row.id,
      scheduled_at: row.scheduled_at,
      note: row.note,
      lead_id: row.lead_id,
      campaign_id: row.campaign_id,
      first_name: lead?.first_name ?? null,
      last_name: lead?.last_name ?? null,
      company: lead?.company ?? null,
      overdue: new Date(row.scheduled_at) < now,
    };
  };

  const all = (callbacks ?? []).map(mapRow);
  const todayItems = all.filter((c) => isToday(c.scheduled_at));
  const upcomingItems = all.filter((c) => !isToday(c.scheduled_at) && new Date(c.scheduled_at) >= now);
  const overdueItems = all.filter((c) => !isToday(c.scheduled_at) && new Date(c.scheduled_at) < now);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Callbacks</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Stay on top of every promise to call back.</p>
      </div>

      {overdueItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-[var(--danger)]">Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <CallbackList items={overdueItems} emptyLabel="No overdue callbacks." />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Today&rsquo;s Callbacks</CardTitle>
        </CardHeader>
        <CardContent>
          <CallbackList items={todayItems} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Upcoming</CardTitle>
        </CardHeader>
        <CardContent>
          <CallbackList items={upcomingItems} emptyLabel="No upcoming callbacks scheduled." />
        </CardContent>
      </Card>
    </div>
  );
}
