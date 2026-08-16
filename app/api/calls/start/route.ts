import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getTwilioClient } from "@/lib/twilio";
import { isTwilioConfigured } from "@/lib/env";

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

  const { data: profile } = await supabase.from("profiles").select("phone").eq("user_id", user.id).single();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!isTwilioConfigured()) {
    await supabase.from("calls").update({ status: "initiated" }).eq("id", call.id);
    return NextResponse.json({
      callId: call.id,
      mode: "demo",
      message: "Twilio is not configured yet. Add your Twilio credentials in environment variables to enable real outbound calls.",
    });
  }

  if (!profile?.phone) {
    await supabase.from("calls").update({ status: "initiated" }).eq("id", call.id);
    return NextResponse.json({
      callId: call.id,
      mode: "demo",
      message: "Add your phone number in Settings → Calling to enable live click-to-call.",
    });
  }

  if (!appUrl) {
    await supabase.from("calls").update({ status: "initiated" }).eq("id", call.id);
    return NextResponse.json({
      callId: call.id,
      mode: "demo",
      message: "Set NEXT_PUBLIC_APP_URL so Twilio can reach your webhooks to place live calls.",
    });
  }

  try {
    const client = getTwilioClient()!;
    const twilioCall = await client.calls.create({
      to: profile.phone,
      from: process.env.TWILIO_PHONE_NUMBER!,
      url: `${appUrl}/api/twilio/voice?callId=${call.id}`,
      statusCallback: `${appUrl}/api/twilio/status?callId=${call.id}`,
      statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
      statusCallbackMethod: "POST",
    });

    await supabase
      .from("calls")
      .update({ twilio_call_sid: twilioCall.sid, status: "initiated" })
      .eq("id", call.id);

    return NextResponse.json({ callId: call.id, mode: "live" });
  } catch {
    await supabase.from("calls").update({ status: "failed", ended_at: new Date().toISOString() }).eq("id", call.id);
    return NextResponse.json(
      { error: "Twilio could not place the call. Check your Twilio credentials and phone numbers." },
      { status: 502 }
    );
  }
}
