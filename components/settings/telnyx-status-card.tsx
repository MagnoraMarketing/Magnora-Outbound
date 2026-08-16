"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, AlertTriangle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatusResponse {
  configured: boolean;
  connectionActive?: boolean | null;
  connectionName?: string | null;
  outboundVoiceProfileId?: string | null;
  outboundVoiceProfileName?: string | null;
  connectionError?: string;
}

function Check({ ok, label, detail }: { ok: boolean | null; label: string; detail?: string }) {
  const Icon = ok === null ? Loader2 : ok ? CheckCircle2 : AlertTriangle;
  return (
    <div className="flex items-start gap-2.5 py-1.5">
      <Icon
        className={cn(
          "mt-0.5 h-4 w-4 shrink-0",
          ok === null && "animate-spin text-[var(--muted-foreground)]",
          ok === true && "text-[var(--success)]",
          ok === false && "text-[var(--warning)]"
        )}
      />
      <div>
        <p className="text-[13.5px] text-[var(--foreground)]">{label}</p>
        {detail && <p className="text-[12px] text-[var(--muted)]">{detail}</p>}
      </div>
    </div>
  );
}

export function TelnyxStatusCard({ telnyxConfigured }: { telnyxConfigured: boolean }) {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(telnyxConfigured);

  useEffect(() => {
    if (!telnyxConfigured) return;
    fetch("/api/telnyx/status")
      .then((res) => res.json())
      .then(setStatus)
      .finally(() => setLoading(false));
  }, [telnyxConfigured]);

  if (!telnyxConfigured) {
    return (
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Telnyx setup</CardTitle>
            <CardDescription>Live diagnostics for your Call Control Application.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-2.5 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
            <p className="text-[13px] text-[var(--muted)]">
              Add <code className="text-[12px]">TELNYX_API_KEY</code>, <code className="text-[12px]">TELNYX_PUBLIC_KEY</code>,
              and <code className="text-[12px]">TELNYX_CONNECTION_ID</code> to your environment variables to enable live
              diagnostics.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Telnyx setup</CardTitle>
          <CardDescription>Live diagnostics for your Call Control Application.</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Check ok={null} label="Checking your Telnyx connection..." />
        ) : status?.connectionError ? (
          <Check ok={false} label="Could not verify TELNYX_CONNECTION_ID" detail={status.connectionError} />
        ) : (
          <div className="divide-y divide-[var(--border)]">
            <Check
              ok={status?.connectionActive ?? false}
              label={status?.connectionName ? `Connected to "${status.connectionName}"` : "Call Control Application connected"}
            />
            <Check
              ok={Boolean(status?.outboundVoiceProfileId)}
              label={
                status?.outboundVoiceProfileId
                  ? `Outbound Voice Profile attached${status.outboundVoiceProfileName ? ` (${status.outboundVoiceProfileName})` : ""}`
                  : "No Outbound Voice Profile attached"
              }
              detail={
                status?.outboundVoiceProfileId
                  ? undefined
                  : "Outbound calls will fail without one. Attach a profile to your Call Control Application in the Telnyx portal."
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
