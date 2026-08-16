"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { LeadStatus } from "@/lib/types/database";

export async function updateLeadStatus(leadId: string, status: LeadStatus) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("leads")
    .update({ status })
    .eq("id", leadId)
    .eq("user_id", user.id);

  if (error) return { error: "Could not update lead status." };

  await supabase.from("activities").insert({
    lead_id: leadId,
    user_id: user.id,
    type: "status_change",
    description: `Status changed to ${status.replace(/_/g, " ")}`,
  });

  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  return { data: true };
}

export async function updateLead(
  leadId: string,
  input: {
    first_name?: string | null;
    last_name?: string | null;
    company?: string | null;
    phone?: string;
    email?: string | null;
    website?: string | null;
  }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase.from("leads").update(input).eq("id", leadId).eq("user_id", user.id);
  if (error) return { error: "Could not update lead." };

  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  return { data: true };
}

export async function addLeadNote(leadId: string, note: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const trimmed = note.trim();
  if (!trimmed) return { error: "Note cannot be empty." };

  const { data: lead } = await supabase.from("leads").select("notes").eq("id", leadId).single();
  const timestamp = new Date().toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const entry = `[${timestamp}] ${trimmed}`;
  const nextNotes = lead?.notes ? `${lead.notes}\n\n${entry}` : entry;

  const { error } = await supabase
    .from("leads")
    .update({ notes: nextNotes })
    .eq("id", leadId)
    .eq("user_id", user.id);

  if (error) return { error: "Could not save note." };

  await supabase.from("activities").insert({
    lead_id: leadId,
    user_id: user.id,
    type: "note",
    description: trimmed,
  });

  revalidatePath(`/leads/${leadId}`);
  return { data: true };
}

export async function releaseLead(leadId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  await supabase.rpc("release_lead_lock", { p_lead_id: leadId });
  return { data: true };
}

export async function deleteLead(leadId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase.from("leads").delete().eq("id", leadId).eq("user_id", user.id);
  if (error) return { error: "Could not delete lead." };

  revalidatePath("/leads");
  return { data: true };
}
