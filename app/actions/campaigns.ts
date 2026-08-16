"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createCampaign(input: { name: string; description?: string }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const name = input.name.trim();
  if (!name) return { error: "Campaign name is required." };

  const { data, error } = await supabase
    .from("campaigns")
    .insert({ user_id: user.id, name, description: input.description?.trim() || null })
    .select("id")
    .single();

  if (error) return { error: "Could not create campaign. Please try again." };

  revalidatePath("/campaigns");
  return { data };
}

export async function updateCampaign(id: string, input: { name: string; description?: string }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("campaigns")
    .update({ name: input.name.trim(), description: input.description?.trim() || null })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: "Could not update campaign." };

  revalidatePath("/campaigns");
  revalidatePath(`/campaigns/${id}`);
  return { data: true };
}

export async function deleteCampaign(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase.from("campaigns").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { error: "Could not delete campaign." };

  revalidatePath("/campaigns");
  return { data: true };
}
