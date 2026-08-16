import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getTelnyxClient } from "@/lib/telnyx";
import { isTelnyxConfigured } from "@/lib/env";

const bodySchema = z.object({
  countryCode: z.string().length(2).default("US"),
  areaCode: z.string().optional(),
  numberType: z.enum(["local", "toll_free", "mobile", "national", "shared_cost"]).optional(),
  locality: z.string().optional(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  if (!isTelnyxConfigured()) {
    return NextResponse.json(
      { error: "Telnyx is not configured yet. Add your Telnyx credentials in environment variables." },
      { status: 400 }
    );
  }

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid search filters." }, { status: 400 });

  const { countryCode, areaCode, numberType, locality } = parsed.data;
  const client = getTelnyxClient()!;

  try {
    const result = await client.availablePhoneNumbers.list({
      filter: {
        country_code: countryCode,
        national_destination_code: areaCode || undefined,
        phone_number_type: numberType,
        locality: locality || undefined,
        limit: 20,
        features: ["voice"],
      },
    });

    const numbers = (result.data ?? []).map((n) => ({
      phone_number: n.phone_number,
      currency: n.cost_information?.currency ?? "USD",
      monthly_cost: n.cost_information?.monthly_cost ?? null,
      upfront_cost: n.cost_information?.upfront_cost ?? null,
      region: n.region_information?.[0]?.region_name ?? null,
      features: n.features?.map((f) => f.name) ?? [],
    }));

    return NextResponse.json({ numbers });
  } catch {
    return NextResponse.json({ error: "Could not search Telnyx numbers right now." }, { status: 502 });
  }
}
