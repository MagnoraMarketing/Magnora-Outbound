import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function ImportStepper({
  steps,
  currentIndex,
}: {
  steps: string[];
  currentIndex: number;
}) {
  return (
    <ol className="flex items-center gap-2">
      {steps.map((step, i) => {
        const done = i < currentIndex;
        const active = i === currentIndex;
        return (
          <li key={step} className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold transition-colors",
                  done && "bg-[var(--primary)] text-white",
                  active && !done && "border-2 border-[var(--primary)] text-[var(--primary)]",
                  !active && !done && "border border-[var(--border-strong)] text-[var(--muted-foreground)]"
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  "text-[13px] font-medium",
                  active || done ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"
                )}
              >
                {step}
              </span>
            </div>
            {i < steps.length - 1 && <span className="h-px w-8 bg-[var(--border)]" />}
          </li>
        );
      })}
    </ol>
  );
}
