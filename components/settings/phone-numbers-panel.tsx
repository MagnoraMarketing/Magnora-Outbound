"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, Star, Trash2, PhoneOutgoing } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import type { PhoneNumber } from "@/lib/types/database";

const COUNTRIES = [
  { code: "DK", label: "Denmark" },
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "DE", label: "Germany" },
  { code: "SE", label: "Sweden" },
  { code: "NO", label: "Norway" },
  { code: "FR", label: "France" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
];

interface SearchResult {
  phone_number: string;
  currency: string;
  monthly_cost: string | null;
  upfront_cost: string | null;
  region: string | null;
  features: string[];
}

const STATUS_VARIANT: Record<PhoneNumber["status"], "success" | "warning" | "danger"> = {
  active: "success",
  pending: "warning",
  failed: "danger",
};

export function PhoneNumbersPanel({
  initialNumbers,
  telnyxConfigured,
}: {
  initialNumbers: PhoneNumber[];
  telnyxConfigured: boolean;
}) {
  const [numbers, setNumbers] = useState(initialNumbers);
  const [country, setCountry] = useState("DK");
  const [areaCode, setAreaCode] = useState("");
  const [numberType, setNumberType] = useState("local");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToast();

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    setSearched(true);
    try {
      const res = await fetch("/api/telnyx/numbers/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countryCode: country, areaCode: areaCode || undefined, numberType }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Search failed", description: json.error, variant: "error" });
        setResults([]);
        return;
      }
      setResults(json.numbers ?? []);
    } catch {
      toast({ title: "Search failed", description: "Please try again.", variant: "error" });
    } finally {
      setSearching(false);
    }
  }

  async function handleBuy(phoneNumber: string) {
    setPurchasing(phoneNumber);
    try {
      const res = await fetch("/api/telnyx/numbers/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Purchase failed", description: json.error, variant: "error" });
        return;
      }
      setNumbers((prev) => [json.number, ...prev]);
      setResults((prev) => prev.filter((r) => r.phone_number !== phoneNumber));
      toast({ title: "Number purchased", description: `${phoneNumber} is now on your account.`, variant: "success" });
      router.refresh();
    } catch {
      toast({ title: "Purchase failed", description: "Please try again.", variant: "error" });
    } finally {
      setPurchasing(null);
    }
  }

  async function handleSetDefault(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/telnyx/numbers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });
      if (!res.ok) throw new Error();
      setNumbers((prev) => prev.map((n) => ({ ...n, is_default: n.id === id })));
      toast({ title: "Default caller ID updated", variant: "success" });
    } catch {
      toast({ title: "Could not update default number", variant: "error" });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRelease(id: string, phoneNumber: string) {
    if (!confirm(`Release ${phoneNumber}? This cannot be undone.`)) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/telnyx/numbers/${id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: "Could not release number", description: json.error, variant: "error" });
        return;
      }
      setNumbers((prev) => prev.filter((n) => n.id !== id));
      toast({ title: "Number released", variant: "success" });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Phone numbers</CardTitle>
          <CardDescription>Search, buy, and manage numbers directly through Telnyx.</CardDescription>
        </div>
        <Badge variant={telnyxConfigured ? "success" : "warning"}>
          {telnyxConfigured ? "Telnyx connected" : "Demo mode"}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        {!telnyxConfigured ? (
          <p className="rounded-md border border-[var(--warning)]/30 bg-[var(--warning-subtle)] px-3 py-2 text-[13px] text-[var(--warning)]">
            Telnyx is not configured yet. Add TELNYX_API_KEY, TELNYX_PUBLIC_KEY, and TELNYX_CONNECTION_ID to your
            environment variables to search and buy numbers here.
          </p>
        ) : (
          <form onSubmit={handleSearch} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label>Country</Label>
              <Select value={country} onChange={(e) => setCountry(e.target.value)}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Area code (optional)</Label>
              <Input
                value={areaCode}
                onChange={(e) => setAreaCode(e.target.value)}
                placeholder="e.g. 415"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={numberType} onChange={(e) => setNumberType(e.target.value)}>
                <option value="local">Local</option>
                <option value="toll_free">Toll-free</option>
                <option value="mobile">Mobile</option>
                <option value="national">National</option>
              </Select>
            </div>
            <Button type="submit" loading={searching}>
              <Search className="h-4 w-4" />
              Search
            </Button>
          </form>
        )}

        {searched && (
          <div className="space-y-2">
            {results.length === 0 && !searching ? (
              <EmptyState
                icon={Search}
                title="No numbers found"
                description="Try a different country, area code, or number type."
                className="border-none bg-transparent py-6"
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-[var(--border)]">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[12px] text-[var(--muted)]">
                      <th className="px-3 py-2 font-medium">Number</th>
                      <th className="px-3 py-2 font-medium">Region</th>
                      <th className="px-3 py-2 font-medium">Monthly</th>
                      <th className="px-3 py-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {results.map((r) => (
                      <tr key={r.phone_number}>
                        <td className="px-3 py-2.5 font-medium tabular-nums text-[var(--foreground)]">
                          {r.phone_number}
                        </td>
                        <td className="px-3 py-2.5 text-[var(--muted)]">{r.region ?? "—"}</td>
                        <td className="px-3 py-2.5 text-[var(--muted)]">
                          {r.monthly_cost ? `${r.monthly_cost} ${r.currency}` : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <Button
                            size="sm"
                            loading={purchasing === r.phone_number}
                            onClick={() => handleBuy(r.phone_number)}
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            Buy
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div>
          <p className="mb-2 text-[13px] font-medium text-[var(--foreground)]">Your numbers</p>
          {numbers.length === 0 ? (
            <EmptyState
              icon={PhoneOutgoing}
              title="No phone numbers yet"
              description="Buy a number above, or add one manually under Calling."
              className="border-none bg-transparent py-6"
            />
          ) : (
            <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
              {numbers.map((n) => (
                <li key={n.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium tabular-nums text-[var(--foreground)]">{n.phone_number}</span>
                    <Badge variant={STATUS_VARIANT[n.status]}>{n.status}</Badge>
                    {n.is_default && (
                      <Badge variant="primary">
                        <Star className="h-3 w-3" /> Default
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {!n.is_default && n.status === "active" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={busyId === n.id}
                        onClick={() => handleSetDefault(n.id)}
                      >
                        Set as default
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={busyId === n.id}
                      onClick={() => handleRelease(n.id, n.phone_number)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
