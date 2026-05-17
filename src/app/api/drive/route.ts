import { NextRequest, NextResponse } from "next/server";
import { saveDocToDrive, getAuthUrl } from "@/lib/drive";

export async function POST(req: NextRequest) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_REFRESH_TOKEN) {
    return NextResponse.json({ error: "Google Drive not configured" }, { status: 400 });
  }
  const { title, content, category } = await req.json();
  try {
    const url = await saveDocToDrive(title, content, category);
    return NextResponse.json({ url });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Drive save failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function GET() {
  if (!process.env.GOOGLE_CLIENT_ID) {
    return NextResponse.json({ error: "Google Drive not configured" }, { status: 400 });
  }
  const url = getAuthUrl();
  return NextResponse.json({ url });
}
