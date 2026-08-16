"use client";

import {
  ThumbsUp,
  ThumbsDown,
  PhoneMissed,
  PhoneOff,
  CalendarClock,
  UserX,
  ShieldOff,
  Trophy,
  MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CALL_OUTCOMES } from "@/lib/constants";
import type { CallOutcome } from "@/lib/types/database";

const ICONS: Record<CallOutcome, typeof ThumbsUp> = {
  interested: ThumbsUp,
  not_interested: ThumbsDown,
  no_answer: PhoneMissed,
  busy: PhoneOff,
  callback: CalendarClock,
  wrong_number: UserX,
  do_not_call: ShieldOff,
  sold: Trophy,
  other: MoreHorizontal,
};

const TONE: Record<CallOutcome, string> = {
  interested: "hover:border-[var(--success)] hover:bg-[var(--success-subtle)] hover:text-[var(--success)]",
  not_interested: "hover:border-[var(--danger)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)]",
  no_answer: "hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]",
  busy: "hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]",
  callback: "hover:border-[var(--warning)] hover:bg-[var(--warning-subtle)] hover:text-[var(--warning)]",
  wrong_number: "hover:border-[var(--warning)] hover:bg-[var(--warning-subtle)] hover:text-[var(--warning)]",
  do_not_call: "hover:border-slate-900 hover:bg-slate-900 hover:text-white dark:hover:border-slate-100 dark:hover:bg-slate-100 dark:hover:text-slate-900",
  sold: "hover:border-[var(--success)] hover:bg-[var(--success)] hover:text-white",
  other: "hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]",
};

export function OutcomeButtons({
  onSelect,
  disabled,
  pendingOutcome,
}: {
  onSelect: (outcome: CallOutcome) => void;
  disabled?: boolean;
  pendingOutcome?: CallOutcome | null;
}) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-3">
      {CALL_OUTCOMES.map((o) => {
        const Icon = ICONS[o.value];
        const isPending = pendingOutcome === o.value;
        return (
          <button
            key={o.value}
            disabled={disabled}
            onClick={() => onSelect(o.value)}
            className={cn(
              "group flex flex-col items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[12.5px] font-medium text-[var(--foreground)] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
              TONE[o.value],
              isPending && "ring-2 ring-[var(--ring)]"
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{o.label}</span>
            <kbd className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1 text-[10px] text-[var(--muted-foreground)] group-hover:border-current">
              {o.shortcut}
            </kbd>
          </button>
        );
      })}
    </div>
  );
}
