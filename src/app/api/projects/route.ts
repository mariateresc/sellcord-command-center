import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

export async function GET() {
  const db = supabaseServer();
  const { data, error } = await db
    .from("projects")
    .select("*, check_ins(*)")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = supabaseServer();
  const { data, error } = await db
    .from("projects")
    .insert({
      name: body.name,
      description: body.description ?? "",
      type: body.type,
      status: body.status ?? "Planning",
      owner: body.owner ?? "",
      next_action: body.next_action ?? "",
      blocker: body.blocker ?? "",
      okrs: [],
      handoff_done: false,
      last_check_in: null,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
