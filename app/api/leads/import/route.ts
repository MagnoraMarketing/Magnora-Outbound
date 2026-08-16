import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isValidPhone } from "@/lib/utils";

const leadInputSchema = z.object({
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  company: z.string().nullable().optional(),
  phone: z.string().min(1),
  email: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

const bodySchema = z.object({
  campaignId: z.string().uuid(),
  rows: z.array(leadInputSchema).min(1).max(500),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid import payload." }, { status: 400 });
  }

  const { campaignId, rows } = parsed.data;

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("id")
    .eq("id", campaignId)
    .eq("user_id", user.id)
    .single();

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }

  const validRows = rows.filter((r) => isValidPhone(r.phone));
  if (validRows.length === 0) {
    return NextResponse.json({ inserted: 0, skipped: rows.length });
  }

  const payload = validRows.map((r) => ({
    campaign_id: campaignId,
    user_id: user.id,
    first_name: r.first_name || null,
    last_name: r.last_name || null,
    company: r.company || null,
    phone: r.phone,
    email: r.email || null,
    website: r.website || null,
    notes: r.notes || null,
    status: "new" as const,
  }));

  const { data: inserted, error } = await supabase
    .from("leads")
    .upsert(payload, { onConflict: "campaign_id,phone", ignoreDuplicates: true })
    .select("id");

  if (error) {
    return NextResponse.json({ error: "Could not import leads." }, { status: 500 });
  }

  if (inserted && inserted.length > 0) {
    await supabase.from("activities").insert(
      inserted.map((lead) => ({
        lead_id: lead.id,
        user_id: user.id,
        type: "lead_imported" as const,
        description: "Imported from CSV",
      }))
    );
  }

  return NextResponse.json({
    inserted: inserted?.length ?? 0,
    skipped: validRows.length - (inserted?.length ?? 0),
  });
}
