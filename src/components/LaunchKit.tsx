"use client";

import { useState } from "react";
import { Card, Btn, Input, Select, Textarea, Spinner } from "./ui";
import { ProjectType } from "@/types";

interface Iteration {
  iteration: number;
  content: string;
  savedAt: string;
}

export default function LaunchKit() {
  const [name, setName] = useState("");
  const [kitType, setKitType] = useState<ProjectType>("Product");
  const [transcript, setTranscript] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [kit, setKit] = useState<string | null>(null);
  const [iterations, setIterations] = useState<Iteration[]>([]);
  const [currentIteration, setCurrentIteration] = useState(0);
  const [updateNote, setUpdateNote] = useState("");
  const [driveStatus, setDriveStatus] = useState<"loading" | "success" | "error" | null>(null);
  const [driveMsg, setDriveMsg] = useState("");
  const [driveLink, setDriveLink] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  async function generate(isUpdate = false) {
    setLoading(true);
    const nextIter = currentIteration + 1;
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: isUpdate ? "launch-kit-update" : "launch-kit",
        payload: isUpdate
          ? { name, kitType, existing: kit, updateNote, iteration: nextIter }
          : { name, kitType, transcript, notes },
      }),
    });
    const data = await res.json();
    if (data.content) {
      setKit(data.content);
      setCurrentIteration(nextIter);
      setIterations(prev => [
        { iteration: nextIter, content: data.content, savedAt: new Date().toISOString() },
        ...prev,
      ]);
      // Persist initial iteration
      if (!isUpdate) {
        await fetch("/api/launch-kits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, type: kitType, iteration: nextIter, content: data.content }),
        });
      }
    }
    setUpdateNote("");
    setLoading(false);
  }

  async function saveToDrive() {
    if (!kit) return;
    setDriveStatus("loading");
    setDriveMsg("Saving to Google Drive...");
    const res = await fetch("/api/drive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: `${name} - Launch Kit v${currentIteration}`, content: kit, category: "Internal Processes" }),
    });
    const data = await res.json();
    if (data.url) {
      setDriveStatus("success");
      setDriveMsg("Saved to Google Drive → Internal Processes");
      setDriveLink(data.url);
    } else {
      setDriveStatus("error");
      setDriveMsg(data.error ?? "Drive save failed. Check Google Drive config.");
    }
  }

  async function downloadPDF() {
    if (!kit) return;
    setPdfLoading(true);
    const res = await fetch("/api/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: `${name} - Launch Kit`, content: kit }),
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${name.replace(/\s+/g, "_")}_Launch_Kit.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setPdfLoading(false);
  }

  return (
    <div>
      <h2 className="text-xl font-semibold m-0 mb-1">Launch kit generator</h2>
      <p className="text-[13px] text-gray-500 mb-6">Describe a new service or process — iterate as details evolve</p>

      {!kit ? (
        <Card>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Input label="Name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Syndicord, Hijacker Process" />
            <Select
              label="Type"
              value={kitType}
              onChange={e => setKitType(e.target.value as ProjectType)}
              options={[{ value: "Product", label: "Product" }, { value: "Project", label: "Project" }]}
            />
          </div>
          <div className="mb-3">
            <Textarea label="Meeting transcript or notes" value={transcript} onChange={e => setTranscript(e.target.value)} placeholder="Paste call transcript, bullet points, rough notes..." rows={5} />
          </div>
          <div className="mb-4">
            <Textarea label="Additional context" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Pricing ideas, constraints, target clients..." rows={3} />
          </div>
          <div className="flex items-center gap-3">
            <Btn onClick={() => generate(false)} disabled={loading || !name.trim()}>
              {loading ? <Spinner /> : null}
              {loading ? "Generating..." : "Generate launch kit ↗"}
            </Btn>
            <span className="text-[12px] text-gray-400">Incomplete info is fine — gaps flagged automatically</span>
          </div>
        </Card>
      ) : (
        <div>
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2 text-[13px] text-gray-500">
              Iteration {currentIteration} · {name}
            </div>
            <div className="flex gap-2">
              <Btn variant="secondary" onClick={() => { setKit(null); setCurrentIteration(0); setIterations([]); }} className="text-[12px]">
                ← New kit
              </Btn>
            </div>
          </div>

          {/* Iteration history */}
          {iterations.length > 1 && (
            <div className="flex gap-1.5 mb-3 overflow-x-auto">
              {iterations.map(it => (
                <button
                  key={it.iteration}
                  onClick={() => setKit(it.content)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                    it.content === kit ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  v{it.iteration}
                </button>
              ))}
            </div>
          )}

          <Card className="mb-3">
            <div className="flex justify-between items-center mb-3">
              <div className="text-[13px] font-semibold">{name} · Launch Kit</div>
              <div className="flex gap-2">
                <Btn variant="secondary" onClick={() => navigator.clipboard.writeText(kit!)} className="text-[12px]">
                  Copy
                </Btn>
                <Btn variant="secondary" onClick={downloadPDF} disabled={pdfLoading} className="text-[12px]">
                  {pdfLoading ? <Spinner /> : null}
                  {pdfLoading ? "Generating..." : "Download PDF"}
                </Btn>
                <Btn onClick={saveToDrive} disabled={driveStatus === "loading" || driveStatus === "success"} className="text-[12px]">
                  {driveStatus === "success" ? "✓ Saved" : "Save to Drive"}
                </Btn>
              </div>
            </div>
            {driveStatus && (
              <div className={`rounded-lg px-3 py-2 text-[13px] mb-3 flex justify-between items-center ${
                driveStatus === "success" ? "bg-green-50 text-green-800" :
                driveStatus === "error" ? "bg-red-50 text-red-800" : "bg-orange-50 text-orange-800"
              }`}>
                <span>{driveMsg}</span>
                {driveLink && <a href={driveLink} target="_blank" rel="noreferrer" className="text-[12px] font-medium underline">Open →</a>}
              </div>
            )}
            <pre className="m-0 text-[13px] leading-relaxed whitespace-pre-wrap text-gray-800 font-sans">{kit}</pre>
          </Card>

          <Card className="border-2 border-indigo-400">
            <div className="text-[13px] font-semibold mb-1">Update this kit</div>
            <p className="text-[12px] text-gray-500 mb-2.5">New meeting? Things changed? Describe what&apos;s new.</p>
            <Textarea value={updateNote} onChange={e => setUpdateNote(e.target.value)} placeholder="e.g. Pricing decided at $1,500/mo. Launch moved to Q3." rows={3} />
            <div className="mt-2">
              <Btn onClick={() => generate(true)} disabled={loading || !updateNote.trim()}>
                {loading ? <Spinner /> : null}
                {loading ? "Updating..." : "Revise kit ↗"}
              </Btn>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
