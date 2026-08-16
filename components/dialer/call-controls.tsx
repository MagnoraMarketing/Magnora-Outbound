"use client";

import { Phone, PhoneCall } from "lucide-react";
import { cn, formatDuration } from "@/lib/utils";

export type CallPhase = "idle" | "dialing" | "ringing" | "connected" | "ended";

const PHASE_LABEL: Record<CallPhase, string> = {
  idle: "Call Lead",
  dialing: "Calling...",
  ringing: "Ringing...",
  connected: "Connected",
  ended: "Call ended",
};

export function CallControls({
  phase,
  elapsedSeconds,
  onCall,
  disabled,
}: {
  phase: CallPhase;
  elapsedSeconds: number;
  onCall: () => void;
  disabled?: boolean;
}) {
  const busy = phase === "dialing" || phase === "ringing" || phase === "connected";

  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <button
        onClick={onCall}
        disabled={disabled || busy}
        className={cn(
          "relative flex h-16 w-64 items-center justify-center gap-2.5 rounded-xl text-[15px] font-semibold text-white shadow-md transition-all cursor-pointer disabled:cursor-not-allowed",
          phase === "connected" ? "bg-[var(--success)]" : "bg-[var(--primary)] hover:bg-[var(--primary-hover)]",
          disabled && !busy && "opacity-50"
        )}
      >
        {(phase === "dialing" || phase === "ringing") && (
          <span className="absolute inset-0 rounded-xl animate-pulse-ring" />
        )}
        {phase === "connected" ? <PhoneCall className="h-5 w-5" /> : <Phone className="h-5 w-5" />}
        {PHASE_LABEL[phase]}
        {phase === "connected" && (
          <span className="ml-1 tabular-nums font-mono text-[14px]">{formatDuration(elapsedSeconds)}</span>
        )}
      </button>
      {phase === "idle" && (
        <p className="text-[12.5px] text-[var(--muted-foreground)]">
          Press <kbd className="rounded border border-[var(--border-strong)] px-1.5 py-0.5 font-mono text-[11px]">Space</kbd> to call
        </p>
      )}
    </div>
  );
}
