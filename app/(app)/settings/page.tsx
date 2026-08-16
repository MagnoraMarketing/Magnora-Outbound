import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/settings/settings-form";
import { isTelnyxConfigured } from "@/lib/env";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: campaigns }, { data: phoneNumbers }] = await Promise.all([
    supabase.from("profiles").select("*").eq("user_id", user.id).single(),
    supabase.from("campaigns").select("id, name").order("name"),
    supabase.from("phone_numbers").select("*").order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Manage your profile, calling setup, and preferences.</p>
      </div>

      <SettingsForm
        email={profile?.email ?? user.email ?? ""}
        name={profile?.name ?? ""}
        phone={profile?.phone ?? ""}
        telnyxPhoneNumber={profile?.telnyx_phone_number ?? ""}
        amdMode={profile?.amd_mode ?? "disabled"}
        callerIdName={profile?.caller_id_name ?? ""}
        defaultCampaignId={profile?.default_campaign_id ?? ""}
        campaigns={campaigns ?? []}
        telnyxConfigured={isTelnyxConfigured()}
        phoneNumbers={phoneNumbers ?? []}
      />
    </div>
  );
}
