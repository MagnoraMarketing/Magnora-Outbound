"use client";

import { useState } from "react";
import Link from "next/link";
import { Phone, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScheduleCallbackModal } from "@/components/callbacks/schedule-callback-modal";

export function LeadActions({ leadId, campaignId }: { leadId: string; campaignId: string }) {
  const [callbackOpen, setCallbackOpen] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" size="sm" onClick={() => setCallbackOpen(true)}>
        <CalendarClock className="h-3.5 w-3.5" />
        Schedule callback
      </Button>
      <Button asChild size="sm">
        <Link href={`/campaigns/${campaignId}/dialer?leadId=${leadId}`}>
          <Phone className="h-3.5 w-3.5" />
          Call
        </Link>
      </Button>
      <ScheduleCallbackModal
        open={callbackOpen}
        onClose={() => setCallbackOpen(false)}
        leadId={leadId}
        campaignId={campaignId}
      />
    </div>
  );
}
