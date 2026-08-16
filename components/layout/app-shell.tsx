"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { PhoneCall, PanelLeftClose, PanelLeftOpen, LogOut, Menu, X } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/utils";

export function AppShell({
  children,
  name,
  email,
}: {
  children: React.ReactNode;
  name: string | null;
  email: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const stored = localStorage.getItem("sidebar:collapsed");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading persisted UI preference on mount
    if (stored) setCollapsed(stored === "true");
  }, []);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close mobile drawer on route change
    setMobileOpen(false);
  }, [pathname]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      localStorage.setItem("sidebar:collapsed", String(!prev));
      return !prev;
    });
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const [firstName] = (name || email || "").split(" ");
  const initials = getInitials(name?.split(" ")[0] ?? email ?? "?", name?.split(" ")[1] ?? "");

  const navContent = (
    <>
      <div className={cn("flex items-center gap-2 px-4 py-4", collapsed && "justify-center px-0")}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)] text-white">
          <PhoneCall className="h-4 w-4" />
        </span>
        {!collapsed && <span className="text-[15px] font-semibold tracking-tight">Magnora Outbound</span>}
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors",
                collapsed && "justify-center px-2",
                active
                  ? "bg-[var(--primary-subtle)] text-[var(--primary)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={2} />
              {!collapsed && item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-[var(--border)] p-3">
        <div className={cn("flex items-center gap-2.5 rounded-md px-2 py-2", collapsed && "justify-center px-0")}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-hover)] text-[12px] font-semibold text-[var(--foreground)]">
            {initials}
          </span>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-[var(--foreground)]">{firstName || "Account"}</p>
              <p className="truncate text-[12px] text-[var(--muted)]">{email}</p>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={handleLogout}
              title="Log out"
              className="shrink-0 rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
        {collapsed && (
          <button
            onClick={handleLogout}
            title="Log out"
            className="mt-1 flex w-full items-center justify-center rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={toggleCollapsed}
          className={cn(
            "mt-1 hidden w-full items-center justify-center gap-2 rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer lg:flex"
          )}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-[width] duration-200 lg:flex",
          collapsed ? "w-[72px]" : "w-[240px]"
        )}
      >
        {navContent}
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--primary)] text-white">
            <PhoneCall className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-semibold">Magnora Outbound</span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          className="rounded-md p-2 text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/40 animate-fade-in" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-[260px] flex-col border-r border-[var(--border)] bg-[var(--surface)] animate-slide-up">
            <div className="flex items-center justify-between px-4 py-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary)] text-white">
                  <PhoneCall className="h-4 w-4" />
                </span>
                <span className="text-[15px] font-semibold tracking-tight">Magnora Outbound</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="rounded-md p-1.5 text-[var(--muted)] cursor-pointer">
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <nav className="flex-1 space-y-0.5 px-3">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium",
                      active
                        ? "bg-[var(--primary-subtle)] text-[var(--primary)]"
                        : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-[var(--border)] p-3">
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <LogOut className="h-[18px] w-[18px]" />
                Log out
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="min-h-screen flex-1 pt-14 lg:pt-0">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
