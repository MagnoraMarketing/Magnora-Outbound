import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getTelnyxClient } from "@/lib/telnyx";

const patchSchema = z.object({ isDefault: z.literal(true) });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const json = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  await supabase.from("phone_numbers").update({ is_default: false }).eq("user_id", user.id);
  const { error } = await supabase
    .from("phone_numbers")
    .update({ is_default: true })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: "Could not set default number." }, { status: 500 });
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { data: number } = await supabase
    .from("phone_numbers")
    .select("telnyx_phone_number_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!number) return NextResponse.json({ error: "Number not found." }, { status: 404 });

  const client = getTelnyxClient();
  if (client && number.telnyx_phone_number_id) {
    try {
      await client.phoneNumbers.delete(number.telnyx_phone_number_id);
    } catch {
      return NextResponse.json({ error: "Telnyx could not release this number right now." }, { status: 502 });
    }
  }

  const { error } = await supabase.from("phone_numbers").delete().eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not remove this number." }, { status: 500 });

  return NextResponse.json({ success: true });
}
