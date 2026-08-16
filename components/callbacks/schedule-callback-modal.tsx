"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { scheduleCallback } from "@/app/actions/callbacks";
import { useToast } from "@/components/ui/toast";

function defaultDateTime() {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
  const date = d.toISOString().slice(0, 10);
  const time = d.toTimeString().slice(0, 5);
  return { date, time };
}

export function ScheduleCallbackModal({
  open,
  onClose,
  leadId,
  campaignId,
  onScheduled,
  onSubmitOverride,
}: {
  open: boolean;
  onClose: () => void;
  leadId: string;
  campaignId: string;
  onScheduled?: () => void;
  /** When provided, called instead of the default scheduleCallback server action (e.g. to save a call outcome + callback together). */
  onSubmitOverride?: (payload: { scheduledAt: string; note?: string }) => Promise<{ error?: string } | void>;
}) {
  const initial = defaultDateTime();
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const scheduledAt = new Date(`${date}T${time}`).toISOString();

    const result = onSubmitOverride
      ? (await onSubmitOverride({ scheduledAt, note: note || undefined })) ?? {}
      : await scheduleCallback({ leadId, campaignId, scheduledAt, note });
    setLoading(false);

    if (result?.error) {
      toast({ title: "Could not schedule callback", description: result.error, variant: "error" });
      return;
    }

    toast({ title: "Callback scheduled", variant: "success" });
    setNote("");
    router.refresh();
    onClose();
    onScheduled?.();
  }

  return (
    <Modal open={open} onClose={onClose} title="Schedule callback" description="We'll surface this on your callbacks list.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="callback-date">Date</Label>
            <Input id="callback-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="callback-time">Time</Label>
            <Input id="callback-time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="callback-note">Note (optional)</Label>
          <Textarea
            id="callback-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What should you remember for this call?"
          />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Schedule callback
          </Button>
        </div>
      </form>
    </Modal>
  );
}
