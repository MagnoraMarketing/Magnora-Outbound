"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const DEMO_LEADS: Array<{
  first_name: string;
  last_name: string;
  company: string;
  phone: string;
  email: string;
  website: string;
}> = [
  { first_name: "John", last_name: "Smith", company: "ABC Company", phone: "+4520123456", email: "john@abccompany.dk", website: "abccompany.dk" },
  { first_name: "Michael", last_name: "Jensen", company: "Nordic Fittings", phone: "+4520123457", email: "michael@nordicfittings.dk", website: "nordicfittings.dk" },
  { first_name: "Peter", last_name: "Hansen", company: "Hansen Consulting", phone: "+4520123458", email: "peter@hansenconsulting.dk", website: "hansenconsulting.dk" },
  { first_name: "Sofie", last_name: "Andersen", company: "Andersen Retail", phone: "+4520123459", email: "sofie@andersenretail.dk", website: "andersenretail.dk" },
  { first_name: "Lars", last_name: "Nielsen", company: "Nielsen & Co", phone: "+4520123460", email: "lars@nielsenco.dk", website: "nielsenco.dk" },
  { first_name: "Emma", last_name: "Pedersen", company: "Pedersen Studio", phone: "+4520123461", email: "emma@pedersenstudio.dk", website: "pedersenstudio.dk" },
  { first_name: "Anders", last_name: "Christensen", company: "Christensen Group", phone: "+4520123462", email: "anders@christensengroup.dk", website: "christensengroup.dk" },
  { first_name: "Mette", last_name: "Larsen", company: "Larsen Interiors", phone: "+4520123463", email: "mette@larseninteriors.dk", website: "larseninteriors.dk" },
  { first_name: "Thomas", last_name: "Sorensen", company: "Sorensen Logistics", phone: "+4520123464", email: "thomas@sorensenlogistics.dk", website: "sorensenlogistics.dk" },
  { first_name: "Ida", last_name: "Rasmussen", company: "Rasmussen Media", phone: "+4520123465", email: "ida@rasmussenmedia.dk", website: "rasmussenmedia.dk" },
  { first_name: "Frederik", last_name: "Jorgensen", company: "Jorgensen Tech", phone: "+4520123466", email: "frederik@jorgensentech.dk", website: "jorgensentech.dk" },
  { first_name: "Laura", last_name: "Madsen", company: "Madsen Wellness", phone: "+4520123467", email: "laura@madsenwellness.dk", website: "madsenwellness.dk" },
  { first_name: "Christian", last_name: "Poulsen", company: "Poulsen Realty", phone: "+4520123468", email: "christian@poulsenrealty.dk", website: "poulsenrealty.dk" },
  { first_name: "Julie", last_name: "Mortensen", company: "Mortensen Design", phone: "+4520123469", email: "julie@mortensendesign.dk", website: "mortensendesign.dk" },
  { first_name: "Mikkel", last_name: "Kristensen", company: "Kristensen Insurance", phone: "+4520123470", email: "mikkel@kristenseninsurance.dk", website: "kristenseninsurance.dk" },
];

export async function seedDemoData() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: campaign, error: campaignError } = await supabase
    .from("campaigns")
    .insert({
      user_id: user.id,
      name: "Demo Leads",
      description: "Sample campaign with fictional leads to explore the dialer.",
    })
    .select("id")
    .single();

  if (campaignError || !campaign) return { error: "Could not create demo campaign." };

  const rows = DEMO_LEADS.map((lead) => ({
    ...lead,
    campaign_id: campaign.id,
    user_id: user.id,
    status: "new" as const,
  }));

  const { data: insertedLeads, error: leadsError } = await supabase
    .from("leads")
    .insert(rows)
    .select("id");

  if (leadsError || !insertedLeads) return { error: "Could not create demo leads." };

  // Give a couple of leads some history so the dialer/dashboard feel alive.
  const [leadA, leadB] = insertedLeads;
  if (leadA) {
    await supabase
      .from("leads")
      .update({ status: "no_answer", last_called_at: new Date(Date.now() - 86400000).toISOString() })
      .eq("id", leadA.id);
    await supabase.from("calls").insert({
      lead_id: leadA.id,
      campaign_id: campaign.id,
      user_id: user.id,
      phone_number: DEMO_LEADS[0].phone,
      status: "no-answer",
      outcome: "no_answer",
      started_at: new Date(Date.now() - 86400000).toISOString(),
      ended_at: new Date(Date.now() - 86400000 + 15000).toISOString(),
      created_at: new Date(Date.now() - 86400000).toISOString(),
    });
    await supabase.from("activities").insert({
      lead_id: leadA.id,
      user_id: user.id,
      type: "call",
      description: "Called — no answer",
      created_at: new Date(Date.now() - 86400000).toISOString(),
    });
  }
  if (leadB) {
    await supabase.from("leads").update({ status: "callback" }).eq("id", leadB.id);
    const scheduledAt = new Date();
    scheduledAt.setHours(scheduledAt.getHours() + 2, 0, 0, 0);
    await supabase.from("callbacks").insert({
      lead_id: leadB.id,
      campaign_id: campaign.id,
      user_id: user.id,
      scheduled_at: scheduledAt.toISOString(),
      note: "Wants to discuss pricing for the annual plan.",
    });
    await supabase.from("activities").insert({
      lead_id: leadB.id,
      user_id: user.id,
      type: "callback_scheduled",
      description: `Callback scheduled for ${scheduledAt.toLocaleString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      })}`,
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/campaigns");
  revalidatePath("/leads");
  revalidatePath("/callbacks");
  return { data: { campaignId: campaign.id } };
}
