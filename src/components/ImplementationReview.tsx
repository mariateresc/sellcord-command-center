"use client";

import { useState, useEffect } from "react";
import { Card, Btn, TypeTag, Textarea, Spinner } from "./ui";
import { Project, CheckIn } from "@/types";

const PRODUCT_CHECK_FIELDS = [
  "What's working?",
  "What needs fixing?",
  "Client feedback",
  "Team issues",
];
const PROJECT_CHECK_FIELDS = [
  "Is the team following the process?",
  "What needs updating?",
  "Blockers or issues",
  "Process gaps?",
];
const PRODUCT_FORM_FIELDS = [
  { q: "How is the service performing this period?", type: "paragraph" },
  { q: "Client satisfaction — any complaints or compliments?", type: "paragraph" },
  { q: "Number of active clients using this service", type: "short" },
  { q: "Any issues or bugs reported?", type: "paragraph" },
  { q: "Is the team following the process correctly?", type: "multiple", opts: ["Yes, fully", "Mostly", "Needs retraining", "Unclear"] },
  { q: "What needs to be fixed or updated?", type: "paragraph" },
  { q: "Anything the Director of Implementation should know?", type: "paragraph" },
];
const PROJECT_FORM_FIELDS = [
  { q: "Is the team following the process?", type: "multiple", opts: ["Yes, fully", "Mostly", "Needs retraining", "Unclear"] },
  { q: "What's working well?", type: "paragraph" },
  { q: "What's not working?", type: "paragraph" },
  { q: "Any updates needed to the SOP or process doc?", type: "paragraph" },
  { q: "Open issues or blockers", type: "paragraph" },
  { q: "Anything the Director of Implementation should know?", type: "paragraph" },
];

function daysAgo(d: string | null) {
  if (!d) return null;
  return Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
}

function healthFor(p: Project) {
  const d = daysAgo(p.last_check_in);
  if (d === null || d > 21) return { color: "#9F1239", bg: "#FFF1F2", label: "Overdue" };
  if (d > 14) return { color: "#92400E", bg: "#FFF7ED", label: "Due soon" };
  return { color: "#166534", bg: "#F0FDF4", label: "On track" };
}

export default function ImplementationReview({ projects, onRefresh }: { projects: Project[]; onRefresh: () => void }) {
  const launched = projects.filter(p => p.status === "Launched");
  const [selId, setSelId] = useState<string | null>(null);
  const [tab, setTab] = useState<"overview" | "check-in" | "history">("overview");
  const [formView, setFormView] = useState(false);
  const [checkInNotes, setCheckInNotes] = useState<Record<string, string>>({});
  const [ownerForm, setOwnerForm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<CheckIn[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const proj = selId ? launched.find(p => p.id === selId) ?? null : null;

  useEffect(() => {
    if (selId && tab === "history") {
      setLoadingHistory(true);
      fetch(`/api/checkins/${selId}`)
        .then(r => r.json())
        .then(data => { setHistory(data); setLoadingHistory(false); });
    }
  }, [selId, tab]);

  async function logCheckIn() {
    if (!proj) return;
    setSubmitting(true);
    const notes = { ...checkInNotes, ownerFormResponses: ownerForm };
    await fetch(`/api/checkins/${proj.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    setSubmitting(false);
    setCheckInNotes({});
    setOwnerForm("");
    onRefresh();
    setTab("history");
  }

  const fields = proj?.type === "Product" ? PRODUCT_CHECK_FIELDS : PROJECT_CHECK_FIELDS;

  if (formView && proj) {
    const formFields = proj.type === "Product" ? PRODUCT_FORM_FIELDS : PROJECT_FORM_FIELDS;
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <Btn variant="secondary" onClick={() => setFormView(false)} className="text-[12px]">← Back</Btn>
          <div>
            <h2 className="text-xl font-semibold m-0">Pre check-in form · {proj.name}</h2>
            <p className="text-[13px] text-gray-500 mt-1">Share with day-to-day owner before each bi-weekly check-in</p>
          </div>
        </div>
        <Card>
          <div className="flex gap-2 items-center mb-4">
            <TypeTag type={proj.type} />
            <span className="text-[12px] text-gray-500">{formFields.length} questions · Google Form template</span>
          </div>
          {formFields.map((f, i) => (
            <div key={i} className="border-b border-gray-100 pb-4 mb-4 last:border-0 last:pb-0 last:mb-0">
              <div className="text-[13px] font-semibold mb-2">{i + 1}. {f.q}</div>
              {f.type === "paragraph" && <div className="h-14 border border-gray-200 rounded-md bg-gray-50" />}
              {f.type === "short" && <div className="h-8 border border-gray-200 rounded-md bg-gray-50 w-2/5" />}
              {f.type === "multiple" && f.opts?.map((o, j) => (
                <div key={j} className="flex items-center gap-2 mb-1.5">
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-300 shrink-0" />
                  <span className="text-[13px]">{o}</span>
                </div>
              ))}
            </div>
          ))}
          <Btn
            className="mt-2"
            onClick={() => navigator.clipboard.writeText(
              `Pre check-in form for ${proj.name}\n\n${formFields.map((f, i) => `${i + 1}. ${f.q}`).join("\n")}`
            )}
          >
            Copy questions
          </Btn>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-semibold m-0 mb-1">Implementation review</h2>
      <p className="text-[13px] text-gray-500 mb-6">Bi-weekly health checks on all launched products and projects</p>

      {launched.length === 0 ? (
        <Card>
          <div className="text-center py-10 text-gray-400">
            <div className="text-3xl mb-2">📊</div>
            <div className="text-[14px]">No launched items yet</div>
          </div>
        </Card>
      ) : (
        <div className={`grid gap-4 ${proj ? "grid-cols-[240px_1fr]" : "grid-cols-1"}`}>
          <div className="flex flex-col gap-2">
            {launched.map(p => {
              const h = healthFor(p);
              const d = daysAgo(p.last_check_in);
              return (
                <Card
                  key={p.id}
                  onClick={() => { setSelId(p.id); setTab("overview"); }}
                  style={{ border: selId === p.id ? "2px solid #6366F1" : undefined }}
                >
                  <div className="flex justify-between items-start mb-1.5">
                    <div className="text-[13px] font-semibold">{p.name}</div>
                    <TypeTag type={p.type} />
                  </div>
                  <div className="text-[11px] text-gray-500 mb-2">{p.owner}</div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[11px] rounded px-2 py-0.5 font-semibold"
                      style={{ background: h.bg, color: h.color }}
                    >
                      {h.label}
                    </span>
                    <span className="text-[11px] text-gray-400">
                      {d === null ? "Never checked in" : `${d}d ago`}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>

          {proj && (
            <div>
              <div className="flex gap-2 items-center mb-4">
                {(["overview", "check-in", "history"] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer ${
                      tab === t ? "bg-blue-800 text-white" : "bg-transparent text-gray-500 border border-gray-200"
                    }`}
                  >
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
                <Btn variant="secondary" onClick={() => setFormView(true)} className="text-[12px] ml-auto">
                  Pre check-in form
                </Btn>
              </div>

              {tab === "overview" && (
                <Card>
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    {(proj.type === "Product"
                      ? [["Active clients", "—"], ["Issues reported", "—"], ["Team adoption", "—"]]
                      : [["Team compliance", "—"], ["Open issues", "—"], ["SOP updated", "—"]]
                    ).map(([lbl, val]) => (
                      <div key={lbl} className="bg-gray-50 rounded-lg p-3">
                        <div className="text-[11px] text-gray-500 mb-1">{lbl}</div>
                        <div className="text-2xl font-semibold">{val}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[12px] text-gray-400">Metrics populate after first check-in is logged</div>
                </Card>
              )}

              {tab === "check-in" && (
                <Card>
                  <div className="text-[13px] font-semibold mb-4">Bi-weekly check-in · {proj.name}</div>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {fields.map(lbl => (
                      <Textarea
                        key={lbl}
                        label={lbl}
                        value={checkInNotes[lbl] ?? ""}
                        onChange={e => setCheckInNotes(n => ({ ...n, [lbl]: e.target.value }))}
                        placeholder="Notes..."
                        rows={3}
                      />
                    ))}
                  </div>
                  <div className="mb-4">
                    <Textarea
                      label="Owner's pre-check-in form responses"
                      value={ownerForm}
                      onChange={e => setOwnerForm(e.target.value)}
                      placeholder="Paste owner's submitted form responses here..."
                      rows={3}
                    />
                  </div>
                  <Btn onClick={logCheckIn} disabled={submitting}>
                    {submitting ? <Spinner /> : null}
                    {submitting ? "Logging..." : "Log check-in ↗"}
                  </Btn>
                </Card>
              )}

              {tab === "history" && (
                <Card>
                  {loadingHistory ? (
                    <div className="flex justify-center py-8"><Spinner /></div>
                  ) : history.length === 0 ? (
                    <div className="text-center py-10 text-gray-400">
                      <div className="text-2xl mb-2">🕐</div>
                      Check-in history appears here after first log
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {history.map(ci => (
                        <div key={ci.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                          <div className="text-[12px] font-semibold text-gray-700 mb-2">
                            {new Date(ci.date).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                          </div>
                          {Object.entries(ci.notes ?? {}).filter(([k]) => k !== "ownerFormResponses").map(([k, v]) => v && (
                            <div key={k} className="mb-1.5">
                              <span className="text-[11px] font-semibold text-gray-500">{k}: </span>
                              <span className="text-[12px] text-gray-700">{v as string}</span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
