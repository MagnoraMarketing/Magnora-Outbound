import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { data: call } = await supabase
    .from("calls")
    .select("id, status, started_at, answered_at, ended_at, duration")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!call) return NextResponse.json({ error: "Call not found." }, { status: 404 });

  return NextResponse.json({ call });
}
