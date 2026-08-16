"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(input: {
  name?: string;
  phone?: string | null;
  telnyxPhoneNumber?: string | null;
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
      ...(input.telnyxPhoneNumber !== undefined ? { telnyx_phone_number: input.telnyxPhoneNumber } : {}),
      ...(input.defaultCampaignId !== undefined ? { default_campaign_id: input.defaultCampaignId } : {}),
    })
    .eq("user_id", user.id);

  if (error) return { error: "Could not update settings." };

  revalidatePath("/settings");
  return { data: true };
}
