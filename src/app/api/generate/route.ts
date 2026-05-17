import { NextRequest, NextResponse } from "next/server";
import { generate } from "@/lib/anthropic";
import { supabaseServer } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { type, payload } = await req.json();

  try {
    let result: string;

    if (type === "okrs") {
      const { project } = payload;
      result = await generate(
        `Generate OKRs for a SellCord ${project.type} named "${project.name}": ${project.description}. Status: ${project.status}.\n\nCreate 2 Objectives each with 2-3 Key Results. Return ONLY valid JSON array:\n[{"objective":"...","keyResults":["...","..."]}]\nNo markdown, no explanation.`
      );
      const clean = result.replace(/```json|```/g, "").trim();
      const okrs = JSON.parse(clean);
      const db = supabaseServer();
      await db.from("projects").update({ okrs }).eq("id", project.id);
      return NextResponse.json({ okrs });
    }

    if (type === "launch-kit") {
      const { name, kitType, transcript, notes } = payload;
      result = await generate(
        `Generate a SellCord ${kitType} launch kit for: ${name}\nType: ${kitType === "Product" ? "Revenue-generating client service" : "Internal process improvement"}\nNotes: ${transcript || "Not yet provided"}\nContext: ${notes || "None"}\n\nSections:\n1. Overview\n2. How it works\n3. ${kitType === "Product" ? "Pricing structure" : "Process flow"}\n4. Team requirements\n5. FAQs (minimum 5)\n6. Rollout plan\n7. Success metrics\n\nMark gaps as [NEEDS INPUT: what's needed]. Professional, concise.`
      );
      return NextResponse.json({ content: result });
    }

    if (type === "launch-kit-update") {
      const { name, kitType, existing, updateNote, iteration } = payload;
      result = await generate(
        `Update this SellCord launch kit based on new information:\n\nUpdate: "${updateNote}"\n\nExisting kit:\n${existing}\n\nRevise only what changed. Keep structure. Mark still-missing sections as [NEEDS INPUT].`
      );
      const db = supabaseServer();
      await db.from("launch_kit_iterations").insert({
        name,
        type: kitType,
        iteration,
        content: result,
      });
      return NextResponse.json({ content: result });
    }

    if (type === "sop") {
      const { title, category, audience, description } = payload;
      result = await generate(
        `Write a SellCord SOP titled "${title}".\nCategory: ${category}.\nAudience: ${audience === "client" ? "Client-facing — friendly, welcoming tone" : "Internal team — clear, direct tone"}.\n\nProcess to document: ${description}\n\nFormat rules:\n- Start with a short welcoming intro sentence (client-facing) or a brief context sentence (internal)\n- Numbered main steps with bold step titles\n- Each step has bullet points with details\n- Sub-bullets (indented) for nested details or options\n- End with a short support/closing note\n- Do NOT include "© 2026 SellCord. All Rights Reserved." — that is added automatically\n\nKeep it professional, concise, and consistent with SellCord's voice.`
      );
      return NextResponse.json({ content: result });
    }

    if (type === "handoff") {
      const { project, ownerName } = payload;
      result = await generate(
        `Create a SellCord handoff package for:\nName: ${project.name}\nType: ${project.type}\nNew owner: ${ownerName}\nDescription: ${project.description}\nLast next action: ${project.next_action || "N/A"}\n\nSections:\n1. Summary (what was built, why it matters)\n2. Current state\n3. Day-to-day responsibilities (tailored to ${project.type} type)\n4. Key contacts (with placeholders)\n5. Tools and resources\n6. Escalation path (when to escalate to Director of Implementation)\n7. First 30 days checklist\n8. Open items\n\nPractical and direct. Internal document.`
      );
      return NextResponse.json({ content: result });
    }

    return NextResponse.json({ error: "Unknown type" }, { status: 400 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Generation failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
