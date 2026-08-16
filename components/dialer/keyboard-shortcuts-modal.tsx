"use client";

import { useState } from "react";
import { Keyboard } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { CALL_OUTCOMES } from "@/lib/constants";

const EXTRA = [
  { keys: "Space", label: "Call lead" },
  { keys: "N", label: "Skip to next lead" },
];

export function KeyboardShortcutsModal() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
      >
        <Keyboard className="h-3.5 w-3.5" />
        Keyboard shortcuts
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Keyboard shortcuts" description="Run the dialer without touching your mouse.">
        <div className="space-y-1.5">
          {EXTRA.map((s) => (
            <Row key={s.keys} keys={s.keys} label={s.label} />
          ))}
          {CALL_OUTCOMES.filter((o) => Number(o.shortcut) <= 7).map((o) => (
            <Row key={o.value} keys={o.shortcut} label={o.label} />
          ))}
        </div>
      </Modal>
    </>
  );
}

function Row({ keys, label }: { keys: string; label: string }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-[13.5px] text-[var(--foreground)]">{label}</span>
      <kbd className="rounded border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[12px] text-[var(--foreground)]">
        {keys}
      </kbd>
    </div>
  );
}
