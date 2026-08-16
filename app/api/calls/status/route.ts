import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { OUTCOME_TO_STATUS } from "@/lib/constants";

const CALL_OUTCOMES = [
  "interested",
  "not_interested",
  "no_answer",
  "busy",
  "wrong_number",
  "callback",
  "sold",
  "do_not_call",
  "other",
] as const;

const bodySchema = z.object({
  callId: z.string().uuid(),
  outcome: z.enum(CALL_OUTCOMES),
  notes: z.string().optional(),
  duration: z.number().int().min(0).optional(),
  callback: z
    .object({
      scheduledAt: z.string(),
      note: z.string().optional(),
    })
    .optional(),
});

const NO_CONNECT_OUTCOMES = new Set(["no_answer", "busy", "wrong_number"]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { callId, outcome, notes, duration, callback } = parsed.data;

  const { data: call } = await supabase.from("calls").select("*").eq("id", callId).eq("user_id", user.id).single();
  if (!call) return NextResponse.json({ error: "Call not found." }, { status: 404 });

  const now = new Date().toISOString();
  const computedDuration =
    duration ?? (call.started_at ? Math.round((Date.now() - new Date(call.started_at).getTime()) / 1000) : 0);

  const nextCallStatus = outcome === "no_answer" ? "no-answer" : outcome === "busy" ? "busy" : "completed";
  const finalStatus = ["completed", "busy", "failed", "no-answer", "canceled"].includes(call.status)
    ? call.status
    : nextCallStatus;

  await supabase
    .from("calls")
    .update({
      status: finalStatus,
      outcome,
      notes: notes || null,
      ended_at: call.ended_at ?? now,
      answered_at: call.answered_at ?? (NO_CONNECT_OUTCOMES.has(outcome) ? null : call.started_at ?? now),
      duration: call.duration ?? computedDuration,
    })
    .eq("id", callId);

  const leadStatus = OUTCOME_TO_STATUS[outcome];
  await supabase
    .from("leads")
    .update({ status: leadStatus, last_called_at: now, locked_by: null, locked_at: null })
    .eq("id", call.lead_id)
    .eq("user_id", user.id);

  const outcomeLabel = outcome.replace(/_/g, " ");
  await supabase.from("activities").insert({
    lead_id: call.lead_id,
    user_id: user.id,
    type: "call",
    description: `Called — ${outcomeLabel}`,
  });

  if (outcome === "callback" && callback?.scheduledAt) {
    await supabase.from("callbacks").insert({
      lead_id: call.lead_id,
      campaign_id: call.campaign_id,
      user_id: user.id,
      scheduled_at: callback.scheduledAt,
      note: callback.note || null,
    });
    await supabase.from("activities").insert({
      lead_id: call.lead_id,
      user_id: user.id,
      type: "callback_scheduled",
      description: `Callback scheduled for ${new Date(callback.scheduledAt).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })}`,
    });
  }

  return NextResponse.json({ success: true });
}
