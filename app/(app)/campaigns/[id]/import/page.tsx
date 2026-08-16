import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CsvImportWizard } from "@/components/csv-import/csv-import-wizard";

export default async function ImportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: campaign } = await supabase.from("campaigns").select("id, name").eq("id", id).single();
  if (!campaign) notFound();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[13px] font-medium text-[var(--muted)]">
          <Link href="/campaigns" className="hover:text-[var(--foreground)]">
            Campaigns
          </Link>{" "}
          /{" "}
          <Link href={`/campaigns/${id}`} className="hover:text-[var(--foreground)]">
            {campaign.name}
          </Link>{" "}
          / Import
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">Import leads</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Bring a CSV of leads into {campaign.name}.</p>
      </div>

      <CsvImportWizard campaignId={id} campaignName={campaign.name} />
    </div>
  );
}
