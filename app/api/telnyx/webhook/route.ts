import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTelnyxWebhook, getTelnyxClient, getConnectionId, decodeClientState, encodeClientState } from "@/lib/telnyx";
import type { CallStatus } from "@/lib/types/database";

interface TelnyxEventPayload {
  call_control_id?: string;
  call_leg_id?: string;
  client_state?: string;
  hangup_cause?: string;
  from?: string;
  to?: string;
  result?: string;
}

interface TelnyxEvent {
  data?: {
    event_type?: string;
    payload?: TelnyxEventPayload;
  };
}

function mapHangupCause(cause: string | undefined): CallStatus {
  if (!cause) return "completed";
  const c = cause.toLowerCase();
  if (c.includes("busy")) return "busy";
  if (c.includes("cancel") || c.includes("no_answer") || c.includes("timeout") || c.includes("no-answer")) {
    return "no-answer";
  }
  if (c === "normal_clearing") return "completed";
  return "failed";
}

const MACHINE_RESULTS = new Set(["machine", "silence", "fax_detected", "not_sure"]);

export async function POST(request: Request) {
  const rawBody = await request.text();

  let event: TelnyxEvent;
  try {
    event = (await verifyTelnyxWebhook(rawBody, request.headers)) as TelnyxEvent;
  } catch {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const eventType = event.data?.event_type;
  const payload = event.data?.payload;
  const state = decodeClientState(payload?.client_state);

  if (!eventType || !payload || !state) {
    return NextResponse.json({ ok: true });
  }

  const admin = createAdminClient();
  const { data: call } = await admin.from("calls").select("*").eq("id", state.callId).single();
  if (!call) return NextResponse.json({ ok: true });

  const client = getTelnyxClient();

  try {
    if (eventType === "call.answered" && state.leg === "agent") {
      // Agent picked up — dial the lead and keep this leg's call_control_id
      // around (in the lead leg's client_state) so we can bridge the two.
      const [{ data: lead }, { data: profile }] = await Promise.all([
        admin.from("leads").select("phone").eq("id", call.lead_id).single(),
        admin.from("profiles").select("amd_mode, caller_id_name").eq("user_id", call.user_id).single(),
      ]);

      if (lead?.phone && client && payload.from) {
        const connectionId = getConnectionId();
        const appUrl = process.env.NEXT_PUBLIC_APP_URL;
        await client.calls.dial({
          connection_id: connectionId!,
          // Same caller ID we used to ring the agent.
          from: payload.from,
          to: lead.phone,
          from_display_name: profile?.caller_id_name || undefined,
          answering_machine_detection:
            profile?.amd_mode && profile.amd_mode !== "disabled" ? profile.amd_mode : undefined,
          webhook_url: `${appUrl}/api/telnyx/webhook`,
          client_state: encodeClientState({
            callId: state.callId,
            leg: "lead",
            agentCallControlId: payload.call_control_id,
          }),
        });
      }
      await admin.from("calls").update({ status: "ringing" }).eq("id", call.id);
    } else if (eventType === "call.answered" && state.leg === "lead") {
      // Lead picked up — bridge them to the already-connected agent leg.
      if (client && state.agentCallControlId && payload.call_control_id) {
        await client.calls.actions.bridge(state.agentCallControlId, {
          call_control_id_to_bridge_with: payload.call_control_id,
        });
      }
      await admin
        .from("calls")
        .update({
          status: "in-progress",
          answered_at: call.answered_at ?? new Date().toISOString(),
          telnyx_leg_call_control_id: payload.call_control_id ?? null,
        })
        .eq("id", call.id);
    } else if (
      (eventType === "call.machine.detection.ended" || eventType === "call.machine.premium.detection.ended") &&
      state.leg === "lead"
    ) {
      // Informational only — the agent still picks the outcome manually.
      if (payload.result && MACHINE_RESULTS.has(payload.result)) {
        await admin.from("activities").insert({
          lead_id: call.lead_id,
          user_id: call.user_id,
          type: "call",
          description: `Answering machine detection: possible voicemail (${payload.result.replace(/_/g, " ")})`,
        });
      }
    } else if (eventType === "call.hangup") {
      const alreadyEnded = ["completed", "busy", "failed", "no-answer", "canceled"].includes(call.status);
      if (!alreadyEnded) {
        const mapped = mapHangupCause(payload.hangup_cause);
        const duration = call.started_at
          ? Math.round((Date.now() - new Date(call.started_at).getTime()) / 1000)
          : null;
        await admin
          .from("calls")
          .update({ status: mapped, ended_at: new Date().toISOString(), duration: call.duration ?? duration })
          .eq("id", call.id);
      }

      // If one leg hangs up while the other is still connected, hang up the other too.
      const otherLegId =
        state.leg === "agent" ? call.telnyx_leg_call_control_id : state.agentCallControlId ?? call.telnyx_call_control_id;
      if (client && otherLegId && otherLegId !== payload.call_control_id) {
        await client.calls.actions.hangup(otherLegId, {}).catch(() => {});
      }
    } else if (eventType === "call.initiated" && state.leg === "agent") {
      await admin.from("calls").update({ status: "initiated" }).eq("id", call.id);
    }
  } catch {
    // Webhook handling errors shouldn't surface to Telnyx — just ack and move on.
  }

  return NextResponse.json({ ok: true });
}
