import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { data: numbers } = await supabase
    .from("phone_numbers")
    .select("*")
    .order("created_at", { ascending: false });

  return NextResponse.json({ numbers: numbers ?? [] });
}
