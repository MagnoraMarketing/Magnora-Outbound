"use server";

import { createClient } from "@/lib/supabase/server";
import type { LeadStatus } from "@/lib/types/database";

export interface DialerLead {
  id: string;
  campaign_id: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  phone: string;
  email: string | null;
  website: string | null;
  status: LeadStatus;
  notes: string | null;
  last_called_at: string | null;
}

export interface DialerContext {
  lead: DialerLead;
  lastActivityDescription: string | null;
  lastActivityAt: string | null;
}

async function buildContext(lead: DialerLead): Promise<DialerContext> {
  const supabase = await createClient();
  const { data: lastActivity } = await supabase
    .from("activities")
    .select("description, created_at")
    .eq("lead_id", lead.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return {
    lead,
    lastActivityDescription: lastActivity?.description ?? null,
    lastActivityAt: lastActivity?.created_at ?? null,
  };
}

export async function getNextDialerLead(campaignId: string): Promise<{ data?: DialerContext | null; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data, error } = await supabase.rpc("get_next_eligible_lead", {
    p_campaign_id: campaignId,
    p_user_id: user.id,
  });

  if (error) return { error: "Could not load the next lead." };
  const lead = data?.[0] as DialerLead | undefined;
  if (!lead) return { data: null };

  return { data: await buildContext(lead) };
}

export async function getCampaignProgress(campaignId: string): Promise<{ leadCount: number; remaining: number }> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("campaign_stats")
    .select("lead_count, remaining_leads")
    .eq("campaign_id", campaignId)
    .single();

  return { leadCount: Number(data?.lead_count ?? 0), remaining: Number(data?.remaining_leads ?? 0) };
}

export async function loadDialerLead(leadId: string): Promise<{ data?: DialerContext | null; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: lead, error } = await supabase
    .from("leads")
    .update({ locked_by: user.id, locked_at: new Date().toISOString() })
    .eq("id", leadId)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !lead) return { error: "Lead not found." };

  return { data: await buildContext(lead as DialerLead) };
}
