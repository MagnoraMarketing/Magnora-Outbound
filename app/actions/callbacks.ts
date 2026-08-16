"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function scheduleCallback(input: {
  leadId: string;
  campaignId: string;
  scheduledAt: string;
  note?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase.from("callbacks").insert({
    lead_id: input.leadId,
    campaign_id: input.campaignId,
    user_id: user.id,
    scheduled_at: input.scheduledAt,
    note: input.note?.trim() || null,
  });

  if (error) return { error: "Could not schedule callback." };

  await supabase
    .from("leads")
    .update({ status: "callback" })
    .eq("id", input.leadId)
    .eq("user_id", user.id);

  await supabase.from("activities").insert({
    lead_id: input.leadId,
    user_id: user.id,
    type: "callback_scheduled",
    description: `Callback scheduled for ${new Date(input.scheduledAt).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })}`,
  });

  revalidatePath("/callbacks");
  revalidatePath("/dashboard");
  revalidatePath(`/leads/${input.leadId}`);
  return { data: true };
}

export async function completeCallback(callbackId: string, leadId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("callbacks")
    .update({ completed: true })
    .eq("id", callbackId)
    .eq("user_id", user.id);

  if (error) return { error: "Could not update callback." };

  await supabase.from("activities").insert({
    lead_id: leadId,
    user_id: user.id,
    type: "callback_completed",
    description: "Callback marked as completed",
  });

  revalidatePath("/callbacks");
  revalidatePath("/dashboard");
  return { data: true };
}
