"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, PartyPopper, StickyNote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { CurrentLeadCard } from "@/components/dialer/current-lead-card";
import { CallControls, type CallPhase } from "@/components/dialer/call-controls";
import { OutcomeButtons } from "@/components/dialer/outcome-buttons";
import { KeyboardShortcutsModal } from "@/components/dialer/keyboard-shortcuts-modal";
import { ScheduleCallbackModal } from "@/components/callbacks/schedule-callback-modal";
import { getNextDialerLead, loadDialerLead, getCampaignProgress, type DialerContext } from "@/app/actions/dialer";
import { releaseLead } from "@/app/actions/leads";
import type { CallOutcome } from "@/lib/types/database";
import { CALL_OUTCOMES } from "@/lib/constants";

const OUTCOME_KEYS: Record<string, CallOutcome> = Object.fromEntries(
  CALL_OUTCOMES.map((o) => [o.shortcut, o.value])
);

export function DialerScreen({
  campaignId,
  campaignName,
  initialLeadId,
}: {
  campaignId: string;
  campaignName: string;
  initialLeadId?: string;
}) {
  const [context, setContext] = useState<DialerContext | null | "loading">("loading");
  const [callId, setCallId] = useState<string | null>(null);
  const [phase, setPhase] = useState<CallPhase>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [savingOutcome, setSavingOutcome] = useState<CallOutcome | null>(null);
  const [callbackOpen, setCallbackOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [progress, setProgress] = useState<{ leadCount: number; remaining: number } | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const answeredAtRef = useRef<number | null>(null);
  const toast = useToast();

  const clearTimers = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    pollRef.current = null;
    timerRef.current = null;
  }, []);

  const loadProgress = useCallback(async () => {
    const p = await getCampaignProgress(campaignId);
    setProgress(p);
  }, [campaignId]);

  const loadLead = useCallback(
    async (leadId?: string) => {
      setContext("loading");
      setPhase("idle");
      setCallId(null);
      setElapsed(0);
      setNoteDraft("");
      clearTimers();

      const result = leadId ? await loadDialerLead(leadId) : await getNextDialerLead(campaignId);
      if (result.error) {
        toast({ title: "Could not load lead", description: result.error, variant: "error" });
        setContext(null);
        return;
      }
      setContext(result.data ?? null);
    },
    [campaignId, clearTimers, toast]
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load on mount
    loadLead(initialLeadId);
    loadProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  function startElapsedTimer() {
    answeredAtRef.current = Date.now();
    timerRef.current = setInterval(() => {
      if (answeredAtRef.current) setElapsed(Math.round((Date.now() - answeredAtRef.current) / 1000));
    }, 1000);
  }

  async function handleCall() {
    if (!context || context === "loading") return;
    setPhase("dialing");

    try {
      const res = await fetch("/api/calls/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: context.lead.id }),
      });
      const json = await res.json();

      if (!res.ok) {
        toast({ title: "Could not start call", description: json.error, variant: "error" });
        setPhase("idle");
        return;
      }

      setCallId(json.callId);

      if (json.mode === "demo") {
        if (json.message) toast({ title: "Demo mode", description: json.message, variant: "info" });
        setPhase("ringing");
        setTimeout(() => {
          setPhase("connected");
          startElapsedTimer();
        }, 1600);
        return;
      }

      // Live Telnyx mode: poll the call record for webhook-driven status updates.
      setPhase("ringing");
      pollRef.current = setInterval(async () => {
        const statusRes = await fetch(`/api/calls/${json.callId}`);
        if (!statusRes.ok) return;
        const { call } = await statusRes.json();
        if (call.status === "in-progress") {
          setPhase("connected");
          if (!answeredAtRef.current) startElapsedTimer();
        } else if (["completed", "busy", "failed", "no-answer", "canceled"].includes(call.status)) {
          clearTimers();
          setPhase("ended");
          if (call.duration) setElapsed(call.duration);
        }
      }, 1500);
    } catch {
      toast({ title: "Could not start call", description: "Please check your connection and try again.", variant: "error" });
      setPhase("idle");
    }
  }

  async function saveOutcome(outcome: CallOutcome, callbackPayload?: { scheduledAt: string; note?: string }) {
    if (!context || context === "loading") return;
    setSavingOutcome(outcome);
    clearTimers();

    try {
      let activeCallId = callId;
      if (!activeCallId) {
        const startRes = await fetch("/api/calls/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId: context.lead.id }),
        });
        const startJson = await startRes.json();
        if (!startRes.ok) throw new Error(startJson.error);
        activeCallId = startJson.callId;
      }

      const res = await fetch("/api/calls/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callId: activeCallId,
          outcome,
          notes: noteDraft || undefined,
          duration: elapsed,
          callback: callbackPayload,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Could not save outcome.");
      }

      toast({ title: "Outcome saved", description: CALL_OUTCOMES.find((o) => o.value === outcome)?.label, variant: "success" });
      await loadProgress();
      await loadLead();
    } catch (err) {
      toast({ title: "Could not save outcome", description: err instanceof Error ? err.message : undefined, variant: "error" });
    } finally {
      setSavingOutcome(null);
    }
  }

  function handleOutcomeSelect(outcome: CallOutcome) {
    if (outcome === "callback") {
      setCallbackOpen(true);
      return;
    }
    saveOutcome(outcome);
  }

  async function handleSkip() {
    if (!context || context === "loading") return;
    await releaseLead(context.lead.id);
    await loadLead();
  }

  // Keyboard shortcuts — ignored while typing in an input/textarea or a modal is open.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (isTyping || callbackOpen || savingOutcome) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (phase === "idle") handleCall();
      } else if (e.key.toLowerCase() === "n") {
        handleSkip();
      } else if (OUTCOME_KEYS[e.key]) {
        handleOutcomeSelect(OUTCOME_KEYS[e.key]);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, callbackOpen, savingOutcome, context]);

  const dialed = progress ? progress.leadCount - progress.remaining : 0;
  const progressPct = progress && progress.leadCount > 0 ? (dialed / progress.leadCount) * 100 : 0;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/campaigns/${campaignId}`} className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--foreground)]">
            <ArrowLeft className="h-3.5 w-3.5" />
            {campaignName}
          </Link>
        </div>
        <KeyboardShortcutsModal />
      </div>

      {progress && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-medium text-[var(--foreground)]">Campaign progress</span>
            <span className="text-[var(--muted)]">
              {dialed} / {progress.leadCount} · {Math.round(progressPct)}%
            </span>
          </div>
          <Progress value={progressPct} />
        </div>
      )}

      {context === "loading" && (
        <Card className="p-10">
          <div className="flex flex-col items-center gap-4">
            <Skeleton className="h-20 w-20 rounded-full" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </Card>
      )}

      {context === null && (
        <Card className="flex flex-col items-center gap-3 p-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--success-subtle)]">
            <PartyPopper className="h-6 w-6 text-[var(--success)]" />
          </div>
          <h2 className="text-lg font-semibold text-[var(--foreground)]">You&rsquo;re all caught up</h2>
          <p className="max-w-sm text-sm text-[var(--muted)]">
            There are no more eligible leads to call in this campaign right now.
          </p>
          <Button asChild variant="secondary">
            <Link href={`/campaigns/${campaignId}`}>Back to campaign</Link>
          </Button>
        </Card>
      )}

      {context && context !== "loading" && (
        <>
          <Card>
            <CurrentLeadCard
              lead={context.lead}
              lastActivityDescription={context.lastActivityDescription}
              lastActivityAt={context.lastActivityAt}
            />
            <div className="border-t border-[var(--border)]">
              <CallControls phase={phase} elapsedSeconds={elapsed} onCall={handleCall} disabled={!!savingOutcome} />
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center gap-2 text-[13px] font-medium text-[var(--foreground)]">
              <StickyNote className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
              Call notes (optional)
            </div>
            <Textarea
              rows={2}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Jot something down before saving the outcome..."
            />
          </Card>

          <Card className="p-5">
            <p className="mb-3 text-[13px] font-medium text-[var(--foreground)]">Call outcome</p>
            <OutcomeButtons onSelect={handleOutcomeSelect} disabled={!!savingOutcome} pendingOutcome={savingOutcome} />
          </Card>

          <div className="flex justify-center">
            <Button variant="ghost" onClick={handleSkip} disabled={!!savingOutcome}>
              Skip to next lead
              <kbd className="ml-1 rounded border border-[var(--border-strong)] px-1.5 text-[11px] text-[var(--muted-foreground)]">N</kbd>
            </Button>
          </div>

          <ScheduleCallbackModal
            open={callbackOpen}
            onClose={() => setCallbackOpen(false)}
            leadId={context.lead.id}
            campaignId={campaignId}
            onSubmitOverride={async ({ scheduledAt, note }) => {
              await saveOutcome("callback", { scheduledAt, note });
            }}
          />
        </>
      )}
    </div>
  );
}
