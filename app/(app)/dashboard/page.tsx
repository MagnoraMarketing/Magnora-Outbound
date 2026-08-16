import Link from "next/link";
import { Phone, PhoneCall, TrendingUp, CalendarClock, Users, Trophy, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ActivityFeed, type ActivityFeedItem } from "@/components/dashboard/activity-feed";
import { CallbackList, type CallbackListEntry } from "@/components/callbacks/callback-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadDemoButton } from "@/components/dashboard/load-demo-button";
import { getFullName } from "@/lib/utils";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: statsRows }, { count: campaignCount }, { data: activityRows }, { data: callbackRows }] =
    await Promise.all([
      supabase.from("profiles").select("name").eq("user_id", user.id).single(),
      supabase.rpc("get_dashboard_stats", { p_user_id: user.id }),
      supabase.from("campaigns").select("id", { count: "exact", head: true }),
      supabase
        .from("activities")
        .select("id, type, description, created_at, lead_id, leads(first_name, last_name)")
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("callbacks")
        .select("id, scheduled_at, note, lead_id, campaign_id, leads(first_name, last_name, company)")
        .eq("completed", false)
        .lte("scheduled_at", new Date(new Date().setHours(23, 59, 59, 999)).toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(8),
    ]);

  const stats = statsRows?.[0] ?? {
    calls_today: 0,
    connected_today: 0,
    answer_rate: 0,
    callbacks_today: 0,
    leads_remaining: 0,
    sales_today: 0,
  };

  const firstName = profile?.name?.split(" ")[0];
  const hasCampaigns = (campaignCount ?? 0) > 0;

  const activityItems: ActivityFeedItem[] = (activityRows ?? []).map((row) => {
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

  const now = new Date();
  const callbackItems: CallbackListEntry[] = (callbackRows ?? []).map((row) => {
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
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {firstName ? `Welcome back, ${firstName}` : "Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Here&rsquo;s how today is going.</p>
        </div>
        <div className="flex items-center gap-2">
          {!hasCampaigns && <LoadDemoButton />}
          <Button asChild>
            <Link href="/campaigns">
              <Phone className="h-4 w-4" />
              Start dialer
            </Link>
          </Button>
        </div>
      </div>

      {!hasCampaigns ? (
        <EmptyState
          icon={Upload}
          title="Import your first CSV to start calling."
          description="Bring in your leads, map the columns, and you'll be dialing in under a minute."
          action={
            <div className="flex items-center gap-2">
              <Button asChild>
                <Link href="/campaigns">
                  <Upload className="h-4 w-4" />
                  Import Leads
                </Link>
              </Button>
              <LoadDemoButton />
            </div>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
            <KpiCard label="Calls" value={Number(stats.calls_today)} icon={PhoneCall} accent="primary" />
            <KpiCard label="Connected" value={Number(stats.connected_today)} icon={Phone} accent="info" />
            <KpiCard label="Answer Rate" value={Number(stats.answer_rate)} suffix="%" icon={TrendingUp} accent="success" />
            <KpiCard label="Callbacks" value={Number(stats.callbacks_today)} icon={CalendarClock} accent="warning" />
            <KpiCard label="Leads Remaining" value={Number(stats.leads_remaining)} icon={Users} accent="primary" />
            <KpiCard label="Sales" value={Number(stats.sales_today)} icon={Trophy} accent="success" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <ActivityFeed items={activityItems} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="items-center">
                <CardTitle>Today&rsquo;s Callbacks</CardTitle>
                <Link href="/callbacks" className="text-[13px] font-medium text-[var(--primary)] hover:underline">
                  View all
                </Link>
              </CardHeader>
              <CardContent>
                <CallbackList items={callbackItems} />
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
