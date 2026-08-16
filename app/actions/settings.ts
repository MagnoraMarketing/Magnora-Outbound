"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(input: {
  name?: string;
  phone?: string | null;
  twilioPhoneNumber?: string | null;
  defaultCampaignId?: string | null;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("profiles")
    .update({
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.twilioPhoneNumber !== undefined ? { twilio_phone_number: input.twilioPhoneNumber } : {}),
      ...(input.defaultCampaignId !== undefined ? { default_campaign_id: input.defaultCampaignId } : {}),
    })
    .eq("user_id", user.id);

  if (error) return { error: "Could not update settings." };

  revalidatePath("/settings");
  return { data: true };
}
