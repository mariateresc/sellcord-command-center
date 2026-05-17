import { NextRequest, NextResponse } from "next/server";
import { generateBrandedPDF } from "@/lib/pdf";

export async function POST(req: NextRequest) {
  const { title, content } = await req.json();
  try {
    const pdfBytes = await generateBrandedPDF(title, content);
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${title.replace(/[^a-z0-9]/gi, "_")}.pdf"`,
      },
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "PDF generation failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
