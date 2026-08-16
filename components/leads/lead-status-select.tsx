"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/input";
import { updateLeadStatus } from "@/app/actions/leads";
import { useToast } from "@/components/ui/toast";
import { LEAD_STATUSES } from "@/lib/constants";
import type { LeadStatus } from "@/lib/types/database";

export function LeadStatusSelect({ leadId, status }: { leadId: string; status: LeadStatus }) {
  const [value, setValue] = useState(status);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function onChange(next: LeadStatus) {
    const prev = value;
    setValue(next);
    setLoading(true);
    const result = await updateLeadStatus(leadId, next);
    setLoading(false);
    if (result.error) {
      setValue(prev);
      toast({ title: "Could not update status", description: result.error, variant: "error" });
      return;
    }
    router.refresh();
  }

  return (
    <Select
      value={value}
      disabled={loading}
      onChange={(e) => onChange(e.target.value as LeadStatus)}
      className="w-auto"
    >
      {LEAD_STATUSES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </Select>
  );
}
