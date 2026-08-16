import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateTwilioSignature } from "@/lib/twilio";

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

  if (!callId) {
    return twiml(`<Say>We couldn't find this call. Goodbye.</Say><Hangup/>`);
  }

  const admin = createAdminClient();
  const { data: call } = await admin.from("calls").select("lead_id").eq("id", callId).single();
  if (!call) {
    return twiml(`<Say>We couldn't find this lead. Goodbye.</Say><Hangup/>`);
  }

  const { data: lead } = await admin.from("leads").select("phone").eq("id", call.lead_id).single();
  if (!lead?.phone) {
    return twiml(`<Say>This lead has no phone number on file. Goodbye.</Say><Hangup/>`);
  }

  const callerId = process.env.TWILIO_PHONE_NUMBER;
  return twiml(
    `<Say>Connecting you now.</Say><Dial callerId="${escapeXml(callerId ?? "")}">${escapeXml(lead.phone)}</Dial>`
  );
}

function twiml(inner: string) {
  return new NextResponse(`<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`, {
    status: 200,
    headers: { "Content-Type": "text/xml" },
  });
}

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
