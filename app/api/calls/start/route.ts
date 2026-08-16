import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getTelnyxClient, getConnectionId, getOutboundCallerId, encodeClientState } from "@/lib/telnyx";
import { isTelnyxConfigured } from "@/lib/env";

const bodySchema = z.object({ leadId: z.string().uuid() });

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { data: lead } = await supabase
    .from("leads")
    .select("id, campaign_id, phone, status")
    .eq("id", parsed.data.leadId)
    .eq("user_id", user.id)
    .single();

  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  if (lead.status === "do_not_call") {
    return NextResponse.json({ error: "This lead is marked Do Not Call." }, { status: 400 });
  }

  const { data: call, error: callError } = await supabase
    .from("calls")
    .insert({
      lead_id: lead.id,
      campaign_id: lead.campaign_id,
      user_id: user.id,
      phone_number: lead.phone,
      status: "queued",
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (callError || !call) return NextResponse.json({ error: "Could not start call." }, { status: 500 });

  async function fallbackToDemo(message: string) {
    await supabase.from("calls").update({ status: "initiated" }).eq("id", call!.id);
    return NextResponse.json({ callId: call!.id, mode: "demo", message });
  }

  if (!isTelnyxConfigured()) {
    return fallbackToDemo(
      "Telnyx is not configured yet. Add your Telnyx credentials in environment variables to enable real outbound calls."
    );
  }

  const [{ data: profile }, fromNumber] = await Promise.all([
    supabase.from("profiles").select("phone").eq("user_id", user.id).single(),
    getOutboundCallerId(supabase, user.id),
  ]);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  const connectionId = getConnectionId();

  if (!fromNumber) {
    return fallbackToDemo("Buy or add a phone number in Settings → Phone Numbers to enable live calling.");
  }
  if (!profile?.phone) {
    return fallbackToDemo("Add your phone number in Settings → Calling to enable live click-to-call.");
  }
  if (!appUrl) {
    return fallbackToDemo("Set NEXT_PUBLIC_APP_URL so Telnyx can reach your webhooks to place live calls.");
  }

  try {
    const client = getTelnyxClient()!;
    const dial = await client.calls.dial({
      connection_id: connectionId!,
      from: fromNumber,
      to: profile.phone,
      webhook_url: `${appUrl}/api/telnyx/webhook`,
      client_state: encodeClientState({ callId: call.id, leg: "agent" }),
    });

    const callControlId = dial.data?.call_control_id;
    if (!callControlId) throw new Error("Telnyx did not return a call_control_id.");

    await supabase
      .from("calls")
      .update({ telnyx_call_control_id: callControlId, status: "initiated" })
      .eq("id", call.id);

    return NextResponse.json({ callId: call.id, mode: "live" });
  } catch {
    await supabase.from("calls").update({ status: "failed", ended_at: new Date().toISOString() }).eq("id", call.id);
    return NextResponse.json(
      { error: "Telnyx could not place the call. Check your Telnyx credentials and phone numbers." },
      { status: 502 }
    );
  }
}
