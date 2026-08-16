import { AlertTriangle } from "lucide-react";

export function SetupRequired() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--surface-subtle)] p-6">
      <div className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--warning-subtle)]">
          <AlertTriangle className="h-5 w-5 text-[var(--warning)]" />
        </div>
        <h1 className="text-base font-semibold text-[var(--foreground)]">Supabase is not configured</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Add <code className="rounded bg-[var(--surface-hover)] px-1 py-0.5 text-[13px]">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
          and{" "}
          <code className="rounded bg-[var(--surface-hover)] px-1 py-0.5 text-[13px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          to your environment variables, then restart the app. See the README for setup steps.
        </p>
      </div>
    </div>
  );
}
