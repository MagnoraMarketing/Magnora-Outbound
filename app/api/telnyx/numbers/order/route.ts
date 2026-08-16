import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getTelnyxClient, getConnectionId } from "@/lib/telnyx";
import { isTelnyxConfigured } from "@/lib/env";

const bodySchema = z.object({ phoneNumber: z.string().min(4) });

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
  if (!parsed.success) return NextResponse.json({ error: "A phone number is required." }, { status: 400 });

  const client = getTelnyxClient()!;
  const connectionId = getConnectionId();

  try {
    const order = await client.numberOrders.create({
      phone_numbers: [{ phone_number: parsed.data.phoneNumber }],
      connection_id: connectionId ?? undefined,
    });

    const orderedNumber = order.data?.phone_numbers?.[0];
    const status = order.data?.status === "success" ? "active" : order.data?.status === "failure" ? "failed" : "pending";

    const { data: row, error } = await supabase
      .from("phone_numbers")
      .insert({
        user_id: user.id,
        phone_number: parsed.data.phoneNumber,
        telnyx_phone_number_id: orderedNumber?.id ?? null,
        telnyx_order_id: order.data?.id ?? null,
        connection_id: connectionId,
        status,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: "The number was purchased but couldn't be saved. Contact support." }, { status: 500 });
    }

    return NextResponse.json({ number: row });
  } catch {
    return NextResponse.json(
      { error: "Telnyx could not complete this purchase. The number may no longer be available." },
      { status: 502 }
    );
  }
}
