"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { updateProfile } from "@/app/actions/settings";
import { useToast } from "@/components/ui/toast";
import { LoadDemoButton } from "@/components/dashboard/load-demo-button";
import { PhoneNumbersPanel } from "@/components/settings/phone-numbers-panel";
import { createClient } from "@/lib/supabase/client";
import type { PhoneNumber } from "@/lib/types/database";

export function SettingsForm({
  email,
  name,
  phone,
  telnyxPhoneNumber,
  defaultCampaignId,
  campaigns,
  telnyxConfigured,
  phoneNumbers,
}: {
  email: string;
  name: string;
  phone: string;
  telnyxPhoneNumber: string;
  defaultCampaignId: string;
  campaigns: { id: string; name: string }[];
  telnyxConfigured: boolean;
  phoneNumbers: PhoneNumber[];
}) {
  const [form, setForm] = useState({ name, phone, telnyxPhoneNumber, defaultCampaignId });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingCalling, setSavingCalling] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    const result = await updateProfile({ name: form.name });
    setSavingProfile(false);
    if (result.error) return toast({ title: "Could not save", description: result.error, variant: "error" });
    toast({ title: "Profile updated", variant: "success" });
    router.refresh();
  }

  async function saveCalling(e: React.FormEvent) {
    e.preventDefault();
    setSavingCalling(true);
    const result = await updateProfile({ phone: form.phone || null, telnyxPhoneNumber: form.telnyxPhoneNumber || null });
    setSavingCalling(false);
    if (result.error) return toast({ title: "Could not save", description: result.error, variant: "error" });
    toast({ title: "Calling settings updated", variant: "success" });
    router.refresh();
  }

  async function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSavingPreferences(true);
    const result = await updateProfile({ defaultCampaignId: form.defaultCampaignId || null });
    setSavingPreferences(false);
    if (result.error) return toast({ title: "Could not save", description: result.error, variant: "error" });
    toast({ title: "Preferences updated", variant: "success" });
    router.refresh();
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={email} disabled />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}>
                Save profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="items-center">
          <div>
            <CardTitle>Calling</CardTitle>
            <CardDescription>Used to place live outbound calls through Telnyx.</CardDescription>
          </div>
          <Badge variant={telnyxConfigured ? "success" : "warning"}>
            {telnyxConfigured ? "Telnyx connected" : "Demo mode"}
          </Badge>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveCalling} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Your phone number</Label>
                <Input
                  type="tel"
                  placeholder="+45 20 12 34 56"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                <p className="text-[12px] text-[var(--muted)]">Telnyx calls you here first, then bridges you to the lead.</p>
              </div>
              <div className="space-y-1.5">
                <Label>Fallback caller ID</Label>
                <Input
                  type="tel"
                  placeholder="+45 89 87 65 43"
                  value={form.telnyxPhoneNumber}
                  onChange={(e) => setForm({ ...form, telnyxPhoneNumber: e.target.value })}
                />
                <p className="text-[12px] text-[var(--muted)]">
                  Used only if no default number is set below in Phone Numbers.
                </p>
              </div>
            </div>
            {!telnyxConfigured && (
              <p className="rounded-md border border-[var(--warning)]/30 bg-[var(--warning-subtle)] px-3 py-2 text-[13px] text-[var(--warning)]">
                Telnyx is not configured yet. Add your Telnyx credentials in environment variables to enable real
                outbound calls. Until then, the dialer runs in demo mode.
              </p>
            )}
            <div className="flex justify-end">
              <Button type="submit" loading={savingCalling}>
                Save calling settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <PhoneNumbersPanel initialNumbers={phoneNumbers} telnyxConfigured={telnyxConfigured} />

      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={savePreferences} className="space-y-4">
            <div className="space-y-1.5 sm:max-w-xs">
              <Label>Default campaign</Label>
              <Select
                value={form.defaultCampaignId}
                onChange={(e) => setForm({ ...form, defaultCampaignId: e.target.value })}
              >
                <option value="">None</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={savingPreferences}>
                Save preferences
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sample data</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <p className="text-[13px] text-[var(--muted)]">Load a demo campaign with fictional leads to explore the dialer.</p>
          <LoadDemoButton />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <p className="text-[13px] text-[var(--muted)]">Sign out of Magnora Outbound on this device.</p>
          <Button variant="secondary" onClick={handleLogout}>
            Log out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
