"use client";

import { useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { LEAD_STATUSES } from "@/lib/constants";

export function LeadsFilters({
  campaigns,
  showCampaignFilter = true,
}: {
  campaigns: { id: string; name: string }[];
  showCampaignFilter?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  function updateParamDebounced(key: string, value: string) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => updateParam(key, value), 300);
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
        <Input
          defaultValue={searchParams.get("q") ?? ""}
          placeholder="Search leads..."
          className="pl-9"
          onChange={(e) => updateParamDebounced("q", e.target.value)}
        />
      </div>
      <Select
        defaultValue={searchParams.get("status") ?? ""}
        className="sm:w-44"
        onChange={(e) => updateParam("status", e.target.value)}
      >
        <option value="">All statuses</option>
        {LEAD_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </Select>
      {showCampaignFilter && (
        <Select
          defaultValue={searchParams.get("campaign") ?? ""}
          className="sm:w-48"
          onChange={(e) => updateParam("campaign", e.target.value)}
        >
          <option value="">All campaigns</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      )}
    </div>
  );
}
