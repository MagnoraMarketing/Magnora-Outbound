import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
        primary: "bg-[var(--primary-subtle)] text-[var(--primary)]",
        success: "bg-[var(--success-subtle)] text-[var(--success)]",
        danger: "bg-[var(--danger-subtle)] text-[var(--danger)]",
        warning: "bg-[var(--warning-subtle)] text-[var(--warning)]",
        info: "bg-[var(--info-subtle)] text-[var(--info)]",
        outline: "border border-[var(--border-strong)] text-[var(--foreground)]",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
