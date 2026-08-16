import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getTelnyxClient, getConnectionId } from "@/lib/telnyx";
import { isTelnyxConfigured } from "@/lib/env";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  if (!isTelnyxConfigured()) {
    return NextResponse.json({ configured: false });
  }

  const client = getTelnyxClient()!;
  const connectionId = getConnectionId();

  try {
    const connection = await client.callControlApplications.retrieve(connectionId!);
    const outboundVoiceProfileId = connection.data?.outbound?.outbound_voice_profile_id ?? null;

    let outboundVoiceProfileName: string | null = null;
    if (outboundVoiceProfileId) {
      const profile = await client.outboundVoiceProfiles.retrieve(outboundVoiceProfileId).catch(() => null);
      outboundVoiceProfileName = profile?.data?.name ?? null;
    }

    return NextResponse.json({
      configured: true,
      connectionActive: connection.data?.active ?? null,
      connectionName: connection.data?.application_name ?? null,
      outboundVoiceProfileId,
      outboundVoiceProfileName,
    });
  } catch {
    return NextResponse.json({
      configured: true,
      connectionError: "Could not reach TELNYX_CONNECTION_ID — check the ID is correct.",
    });
  }
}
