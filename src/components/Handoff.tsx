"use client";

import { useState } from "react";
import { Card, Btn, Input, Select, Spinner } from "./ui";
import { Project } from "@/types";

export default function Handoff({
  projects,
  onRefresh,
}: {
  projects: Project[];
  onRefresh: () => void;
}) {
  const launched = projects.filter(p => p.status === "Launched");
  const [selId, setSelId] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [pkg, setPkg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [driveStatus, setDriveStatus] = useState<"loading" | "success" | "error" | null>(null);
  const [driveMsg, setDriveMsg] = useState("");
  const [driveLink, setDriveLink] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [marking, setMarking] = useState(false);

  const project = selId ? projects.find(p => p.id === selId) : null;

  async function generate() {
    if (!project) return;
    setLoading(true);
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "handoff", payload: { project, ownerName } }),
    });
    const data = await res.json();
    setPkg(data.content ?? null);
    setLoading(false);
  }

  async function saveToDrive() {
    if (!pkg || !project) return;
    setDriveStatus("loading");
    setDriveMsg("Saving handoff package to Google Drive...");
    const res = await fetch("/api/drive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${project.name} - Handoff Package`,
        content: pkg,
        category: "Internal Processes",
      }),
    });
    const data = await res.json();
    if (data.url) {
      setDriveStatus("success");
      setDriveMsg("Saved → SellCord SOPs / Internal Processes");
      setDriveLink(data.url);
    } else {
      setDriveStatus("error");
      setDriveMsg(data.error ?? "Drive save failed.");
    }
  }

  async function downloadPDF() {
    if (!pkg || !project) return;
    setPdfLoading(true);
    const res = await fetch("/api/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: `${project.name} - Handoff Package`, content: pkg }),
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project.name.replace(/\s+/g, "_")}_Handoff.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setPdfLoading(false);
  }

  async function markHandoffDone() {
    if (!project) return;
    setMarking(true);
    await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handoff_done: true }),
    });
    setMarking(false);
    onRefresh();
  }

  return (
    <div>
      <h2 className="text-xl font-semibold m-0 mb-1">Handoff package</h2>
      <p className="text-[13px] text-gray-500 mb-6">
        Transfer day-to-day ownership cleanly — stay in architect mode
      </p>

      {launched.length === 0 ? (
        <Card>
          <div className="text-center py-10 text-gray-400">
            <div className="text-3xl mb-2">→</div>
            <div className="text-[14px]">No launched items yet</div>
          </div>
        </Card>
      ) : (
        <>
          <Card className="mb-4">
            <div className="grid grid-cols-2 gap-3 mb-4">
              <Select
                label="Launched item"
                value={selId}
                onChange={e => { setSelId(e.target.value); setPkg(null); setDriveStatus(null); }}
                options={[
                  { value: "", label: "Select..." },
                  ...launched.map(p => ({ value: p.id, label: `${p.name} (${p.type})` })),
                ]}
              />
              <Input
                label="New day-to-day owner"
                value={ownerName}
                onChange={e => setOwnerName(e.target.value)}
                placeholder="Name or role"
              />
            </div>
            <Btn
              onClick={generate}
              disabled={loading || !selId || !ownerName.trim()}
            >
              {loading ? <Spinner /> : null}
              {loading ? "Generating..." : "Generate handoff package ↗"}
            </Btn>
          </Card>

          {pkg && project && (
            <Card>
              <div className="flex justify-between items-center mb-3">
                <div>
                  <div className="text-[13px] font-semibold">Handoff · {project.name}</div>
                  <div className="text-[11px] text-gray-500 mt-0.5">New owner: {ownerName}</div>
                </div>
                <div className="flex gap-2">
                  <Btn variant="secondary" onClick={() => navigator.clipboard.writeText(pkg)} className="text-[12px]">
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
                    {driveStatus === "success" ? "✓ Saved" : "Save to Drive"}
                  </Btn>
                </div>
              </div>

              {driveStatus && (
                <div className={`rounded-lg px-3.5 py-2.5 text-[13px] mb-3 flex justify-between items-center ${
                  driveStatus === "success" ? "bg-green-50 text-green-800" :
                  driveStatus === "error" ? "bg-red-50 text-red-800" : "bg-orange-50 text-orange-800"
                }`}>
                  <span>{driveMsg}</span>
                  {driveLink && <a href={driveLink} target="_blank" rel="noreferrer" className="text-[12px] font-medium underline">Open →</a>}
                </div>
              )}

              <pre className="mt-2 text-[13px] leading-relaxed whitespace-pre-wrap text-gray-800 font-sans">{pkg}</pre>

              {!project.handoff_done && (
                <div className="border-t border-gray-100 mt-4 pt-3 flex justify-between items-center">
                  <div className="text-[13px] text-gray-600">Mark handoff as complete?</div>
                  <Btn variant="success" onClick={markHandoffDone} disabled={marking} className="text-[12px]">
                    {marking ? <Spinner /> : "✓ Mark complete"}
                  </Btn>
                </div>
              )}
              {project.handoff_done && (
                <div className="border-t border-gray-100 mt-4 pt-3 text-[13px] text-green-700 font-medium">
                  ✓ Handoff complete
                </div>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
