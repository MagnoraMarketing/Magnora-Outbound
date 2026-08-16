import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  icon: Icon,
  accent,
  suffix,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  accent?: "primary" | "success" | "warning" | "info";
  suffix?: string;
}) {
  const accentClass = {
    primary: "bg-[var(--primary-subtle)] text-[var(--primary)]",
    success: "bg-[var(--success-subtle)] text-[var(--success)]",
    warning: "bg-[var(--warning-subtle)] text-[var(--warning)]",
    info: "bg-[var(--info-subtle)] text-[var(--info)]",
  }[accent ?? "primary"];

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-[var(--muted)]">{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", accentClass)}>
          <Icon className="h-4 w-4" strokeWidth={2} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-[var(--foreground)]">
        {value}
        {suffix && <span className="ml-1 text-sm font-medium text-[var(--muted)]">{suffix}</span>}
      </p>
    </Card>
  );
}
