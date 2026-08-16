"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { AmdMode } from "@/lib/types/database";

export async function updateProfile(input: {
  name?: string;
  phone?: string | null;
  telnyxPhoneNumber?: string | null;
  defaultCampaignId?: string | null;
  amdMode?: AmdMode;
  callerIdName?: string | null;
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
      ...(input.amdMode !== undefined ? { amd_mode: input.amdMode } : {}),
      ...(input.callerIdName !== undefined ? { caller_id_name: input.callerIdName } : {}),
    })
    .eq("user_id", user.id);

  if (error) return { error: "Could not update settings." };

  revalidatePath("/settings");
  return { data: true };
}
