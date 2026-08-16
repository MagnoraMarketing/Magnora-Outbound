import "server-only";
import twilio from "twilio";
import { isTwilioConfigured } from "@/lib/env";

export function getTwilioClient() {
  if (!isTwilioConfigured()) return null;
  return twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!);
}

export function validateTwilioSignature(url: string, params: Record<string, string>, signature: string | null) {
  if (!process.env.TWILIO_AUTH_TOKEN || !signature) return false;
  return twilio.validateRequest(process.env.TWILIO_AUTH_TOKEN, signature, url, params);
}
