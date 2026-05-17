import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = supabaseServer();
  const { data, error } = await db
    .from("check_ins")
    .select("*")
    .eq("project_id", id)
    .order("date", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const db = supabaseServer();

  const today = new Date().toISOString().split("T")[0];

  const { data, error } = await db
    .from("check_ins")
    .insert({ project_id: id, date: today, notes: body.notes })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Update project's last_check_in
  await db.from("projects").update({ last_check_in: today }).eq("id", id);

  return NextResponse.json(data);
}
