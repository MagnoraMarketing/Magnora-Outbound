import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DialerScreen } from "@/components/dialer/dialer-screen";

export default async function CampaignDialerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ leadId?: string }>;
}) {
  const { id } = await params;
  const { leadId } = await searchParams;
  const supabase = await createClient();

  const { data: campaign } = await supabase.from("campaigns").select("id, name").eq("id", id).single();
  if (!campaign) notFound();

  return <DialerScreen campaignId={campaign.id} campaignName={campaign.name} initialLeadId={leadId} />;
}
