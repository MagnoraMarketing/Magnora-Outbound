import "server-only";
import Telnyx from "telnyx";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isTelnyxConfigured } from "@/lib/env";

let cachedClient: Telnyx | null | undefined;

/** Server-only Telnyx client. `apiKey`/`publicKey` fall back to TELNYX_API_KEY / TELNYX_PUBLIC_KEY. */
export function getTelnyxClient(): Telnyx | null {
  if (!isTelnyxConfigured()) return null;
  if (cachedClient === undefined) {
    cachedClient = new Telnyx({
      apiKey: process.env.TELNYX_API_KEY,
      publicKey: process.env.TELNYX_PUBLIC_KEY,
    });
  }
  return cachedClient;
}

export function getConnectionId() {
  return process.env.TELNYX_CONNECTION_ID ?? null;
}

/**
 * Verifies the Ed25519 webhook signature (telnyx-signature-ed25519 /
 * telnyx-timestamp headers) and returns the parsed event. Throws if the
 * signature is missing or invalid.
 */
export async function verifyTelnyxWebhook(rawBody: string, headers: Headers) {
  const client = getTelnyxClient();
  if (!client) throw new Error("Telnyx is not configured.");

  const headerRecord: Record<string, string> = {};
  headers.forEach((value, key) => (headerRecord[key] = value));

  return client.webhooks.unwrap(rawBody, { headers: headerRecord });
}

/** The caller ID to dial out from: the user's default purchased number, a manually entered one, or the env fallback. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getOutboundCallerId(supabase: SupabaseClient<any>, userId: string) {
  const [{ data: defaultNumber }, { data: profile }] = await Promise.all([
    supabase
      .from("phone_numbers")
      .select("phone_number")
      .eq("user_id", userId)
      .eq("is_default", true)
      .eq("status", "active")
      .maybeSingle(),
    supabase.from("profiles").select("telnyx_phone_number").eq("user_id", userId).single(),
  ]);

  return defaultNumber?.phone_number || profile?.telnyx_phone_number || process.env.TELNYX_PHONE_NUMBER || null;
}

export interface CallClientState {
  callId: string;
  leg: "agent" | "lead";
  agentCallControlId?: string;
}

export function encodeClientState(state: CallClientState) {
  return Buffer.from(JSON.stringify(state)).toString("base64");
}

export function decodeClientState(encoded: string | null | undefined): CallClientState | null {
  if (!encoded) return null;
  try {
    return JSON.parse(Buffer.from(encoded, "base64").toString("utf-8"));
  } catch {
    return null;
  }
}
