"use client";

import { useState } from "react";
import { Card, Btn, Input, Select, Textarea, Spinner } from "./ui";

const SOP_CATS = ["Client-Facing", "Internal Processes", "Service-Specific", "Onboarding"];

export default function SOPGenerator() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Client-Facing");
  const [audience, setAudience] = useState<"client" | "internal">("client");
  const [description, setDescription] = useState("");
  const [sop, setSop] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [driveStatus, setDriveStatus] = useState<"loading" | "success" | "error" | null>(null);
  const [driveMsg, setDriveMsg] = useState("");
  const [driveLink, setDriveLink] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  async function generate() {
    setLoading(true);
    setDriveStatus(null);
    setDriveLink(null);
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "sop", payload: { title, category, audience, description } }),
    });
    const data = await res.json();
    setSop(data.content ?? null);
    setLoading(false);
  }

  async function saveToDrive() {
    if (!sop) return;
    setDriveStatus("loading");
    setDriveMsg("Saving Google Doc to Drive...");
    const res = await fetch("/api/drive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: `${title} - SOP`, content: sop, category }),
    });
    const data = await res.json();
    if (data.url) {
      setDriveStatus("success");
      setDriveMsg(`Google Doc saved → SellCord SOPs / ${category}`);
      setDriveLink(data.url);
    } else {
      setDriveStatus("error");
      setDriveMsg(data.error ?? "Could not save. Check Google Drive config.");
    }
  }

  async function downloadPDF() {
    if (!sop) return;
    setPdfLoading(true);
    const res = await fetch("/api/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content: sop }),
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.replace(/\s+/g, "_")}_SOP.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setPdfLoading(false);
  }

  return (
    <div>
      <h2 className="text-xl font-semibold m-0 mb-1">SOP generator</h2>
      <p className="text-[13px] text-gray-500 mb-6">
        Describe a process → SellCord-formatted SOP → saved as Google Doc + branded PDF
      </p>

      <Card className="mb-4">
        <div className="grid grid-cols-2 gap-3 mb-3">
          <Input label="SOP title" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Connecting API Credentials" />
          <Select
            label="Google Drive folder"
            value={category}
            onChange={e => setCategory(e.target.value)}
            options={SOP_CATS.map(c => ({ value: c, label: c }))}
          />
        </div>
        <div className="mb-3">
          <label className="text-[12px] text-gray-500 font-medium block mb-1.5">Audience</label>
          <div className="flex gap-4">
            {([["client", "Client-facing"], ["internal", "Internal team"]] as const).map(([val, lbl]) => (
              <label key={val} className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input
                  type="radio"
                  name="audience"
                  value={val}
                  checked={audience === val}
                  onChange={() => setAudience(val)}
                  className="accent-blue-700"
                />
                {lbl}
              </label>
            ))}
          </div>
        </div>
        <div className="mb-4">
          <Textarea label="Describe the process" value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe the steps, tools used, who does what, any key notes..." rows={5} />
        </div>
        <Btn onClick={generate} disabled={loading || !title.trim() || !description.trim()}>
          {loading ? <Spinner /> : null}
          {loading ? "Generating..." : "Generate SOP ↗"}
        </Btn>
      </Card>

      {sop && (
        <Card>
          <div className="flex justify-between items-center mb-3">
            <div>
              <div className="text-[13px] font-semibold">{title}</div>
              <div className="text-[11px] text-gray-500 mt-0.5">SellCord SOPs / {category}</div>
            </div>
            <div className="flex gap-2">
              <Btn variant="secondary" onClick={() => navigator.clipboard.writeText(sop)} className="text-[12px]">
                Copy
              </Btn>
              <Btn variant="secondary" onClick={downloadPDF} disabled={pdfLoading} className="text-[12px]">
                {pdfLoading ? <Spinner /> : null}
                {pdfLoading ? "Generating..." : "Download PDF"}
              </Btn>
              <Btn
                onClick={saveToDrive}
                disabled={driveStatus === "loading" || driveStatus === "success"}
                className="text-[12px]"
              >
                {driveStatus === "success" ? "✓ Saved to Drive" : "Save to Drive"}
              </Btn>
            </div>
          </div>

          {driveStatus && (
            <div className={`rounded-lg px-3.5 py-2.5 text-[13px] mb-3 flex justify-between items-center ${
              driveStatus === "success" ? "bg-green-50 text-green-800" :
              driveStatus === "error" ? "bg-red-50 text-red-800" : "bg-orange-50 text-orange-800"
            }`}>
              <span>{driveMsg}</span>
              {driveLink && (
                <a href={driveLink} target="_blank" rel="noreferrer" className="text-[12px] font-medium underline">
                  Open doc →
                </a>
              )}
            </div>
          )}

          <pre className="mt-3 text-[13px] leading-relaxed whitespace-pre-wrap text-gray-800 font-sans">{sop}</pre>

          <div className="border-t border-gray-100 mt-4 pt-3 text-[11px] text-gray-400 text-center">
            © 2026 SellCord. All Rights Reserved.
          </div>
        </Card>
      )}
    </div>
  );
}
