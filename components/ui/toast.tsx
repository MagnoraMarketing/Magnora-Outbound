"use client";

import * as React from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";

type ToastVariant = "success" | "error" | "info";
type ToastItem = { id: number; title: string; description?: string; variant: ToastVariant };

const ToastContext = React.createContext<{
  push: (t: Omit<ToastItem, "id">) => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const idRef = React.useRef(0);

  const push = React.useCallback((t: Omit<ToastItem, "id">) => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 4000);
  }, []);

  const dismiss = (id: number) => setToasts((prev) => prev.filter((x) => x.id !== id));

  const icon: Record<ToastVariant, React.ReactNode> = {
    success: <CheckCircle2 className="h-4.5 w-4.5 text-[var(--success)]" />,
    error: <XCircle className="h-4.5 w-4.5 text-[var(--danger)]" />,
    info: <Info className="h-4.5 w-4.5 text-[var(--info)]" />,
  };

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-full max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-slide-up flex items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 shadow-lg"
          >
            {icon[t.variant]}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--foreground)]">{t.title}</p>
              {t.description && <p className="mt-0.5 text-[13px] text-[var(--muted)]">{t.description}</p>}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx.push;
}
