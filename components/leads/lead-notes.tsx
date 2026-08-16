"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { addLeadNote } from "@/app/actions/leads";
import { useToast } from "@/components/ui/toast";

export function LeadNotes({ leadId, notes }: { leadId: string; notes: string | null }) {
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setLoading(true);
    const result = await addLeadNote(leadId, draft);
    setLoading(false);
    if (result.error) {
      toast({ title: "Could not save note", description: result.error, variant: "error" });
      return;
    }
    setDraft("");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {notes ? (
        <div className="whitespace-pre-wrap rounded-lg bg-[var(--surface-subtle)] p-3.5 text-[13.5px] leading-relaxed text-[var(--foreground)]">
          {notes}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-[var(--border-strong)] py-8 text-center">
          <StickyNote className="h-5 w-5 text-[var(--muted-foreground)]" />
          <p className="text-[13px] text-[var(--muted)]">No notes yet.</p>
        </div>
      )}
      <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a note about this lead..."
          rows={2}
          className="flex-1"
        />
        <Button type="submit" loading={loading} disabled={!draft.trim()}>
          Add note
        </Button>
      </form>
    </div>
  );
}
