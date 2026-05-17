import { NextRequest, NextResponse } from "next/server";
import { exchangeCode } from "@/lib/drive";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.json({ error: "No code" }, { status: 400 });
  const tokens = await exchangeCode(code);
  // Show the refresh token so the user can set it as env var
  return NextResponse.json({
    message: "Save this as GOOGLE_REFRESH_TOKEN in your env vars",
    refresh_token: tokens.refresh_token,
    tokens,
  });
}
