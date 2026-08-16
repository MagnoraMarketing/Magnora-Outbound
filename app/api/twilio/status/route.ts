import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateTwilioSignature } from "@/lib/twilio";
import type { CallStatus } from "@/lib/types/database";

const STATUS_MAP: Record<string, CallStatus> = {
  queued: "queued",
  initiated: "initiated",
  ringing: "ringing",
  "in-progress": "in-progress",
  completed: "completed",
  busy: "busy",
  failed: "failed",
  "no-answer": "no-answer",
  canceled: "canceled",
};

export async function POST(request: Request) {
  const url = new URL(request.url);
  const callId = url.searchParams.get("callId");

  const formData = await request.formData();
  const params: Record<string, string> = {};
  formData.forEach((value, key) => (params[key] = String(value)));

  const signature = request.headers.get("x-twilio-signature");
  const externalUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? url.origin}${url.pathname}${url.search}`;
  const isValid = validateTwilioSignature(externalUrl, params, signature);
  if (!isValid) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  if (!callId) return NextResponse.json({ ok: true });

  const twilioStatus = params.CallStatus;
  const mappedStatus = STATUS_MAP[twilioStatus];
  if (!mappedStatus) return NextResponse.json({ ok: true });

  const admin = createAdminClient();
  const { data: call } = await admin.from("calls").select("*").eq("id", callId).single();
  if (!call) return NextResponse.json({ ok: true });

  const update: Record<string, unknown> = { status: mappedStatus };
  if (params.CallSid) update.twilio_call_sid = params.CallSid;

  if (mappedStatus === "in-progress" && !call.answered_at) {
    update.answered_at = new Date().toISOString();
  }

  if (["completed", "busy", "failed", "no-answer", "canceled"].includes(mappedStatus)) {
    update.ended_at = new Date().toISOString();
    if (params.CallDuration) update.duration = parseInt(params.CallDuration, 10);
  }

  await admin.from("calls").update(update).eq("id", callId);

  return NextResponse.json({ ok: true });
}
