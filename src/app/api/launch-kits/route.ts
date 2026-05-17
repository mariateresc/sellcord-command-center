import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name");
  const db = supabaseServer();
  let q = db.from("launch_kit_iterations").select("*").order("created_at", { ascending: false });
  if (name) q = q.eq("name", name);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = supabaseServer();
  const { data, error } = await db
    .from("launch_kit_iterations")
    .insert({ name: body.name, type: body.type, iteration: body.iteration, content: body.content })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
