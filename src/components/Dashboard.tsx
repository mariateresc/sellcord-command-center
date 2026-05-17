"use client";

import { useState } from "react";
import {
  Badge, TypeTag, Card, Btn, Input, Select, Textarea, StatusMsg, Spinner,
} from "./ui";
import { Project, ProjectStatus, ProjectType, OKR } from "@/types";

const PHASES: ProjectStatus[] = ["Planning", "In Progress", "Launched", "On Hold"];
const PHASE_DOT: Record<ProjectStatus, string> = {
  Planning: "#6366F1",
  "In Progress": "#F97316",
  Launched: "#22C55E",
  "On Hold": "#F43F5E",
};

function daysAgo(d: string | null) {
  if (!d) return null;
  return Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
}

export default function Dashboard({
  projects,
  onRefresh,
  setSection,
}: {
  projects: Project[];
  onRefresh: () => void;
  setSection: (s: string) => void;
}) {
  const [selected, setSelected] = useState<Project | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<Partial<Project>>({});
  const [activeType, setActiveType] = useState<"All" | ProjectType>("All");
  const [showAdd, setShowAdd] = useState(false);
  const [newP, setNewP] = useState({ name: "", description: "", status: "Planning" as ProjectStatus, owner: "", next_action: "", blocker: "", type: "Product" as ProjectType });
  const [newTask, setNewTask] = useState("");
  const [taskStatus, setTaskStatus] = useState<"loading" | "success" | "error" | null>(null);
  const [taskMsg, setTaskMsg] = useState("");
  const [generatingOKRs, setGeneratingOKRs] = useState(false);
  const [saving, setSaving] = useState(false);

  const displayed = activeType === "All" ? projects : projects.filter(p => p.type === activeType);
  const grouped = PHASES.reduce<Record<string, Project[]>>((acc, s) => {
    acc[s] = displayed.filter(p => p.status === s);
    return acc;
  }, {});

  const proj = selected ? projects.find(p => p.id === selected.id) ?? null : null;

  function openProject(p: Project) {
    setSelected(p);
    setEditData({ ...p });
    setEditMode(false);
    setNewTask("");
    setTaskMsg("");
    setTaskStatus(null);
  }

  async function saveEdit() {
    if (!proj) return;
    setSaving(true);
    await fetch(`/api/projects/${proj.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editData),
    });
    setSaving(false);
    setEditMode(false);
    onRefresh();
  }

  async function addProject() {
    if (!newP.name.trim()) return;
    await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newP),
    });
    setShowAdd(false);
    setNewP({ name: "", description: "", status: "Planning", owner: "", next_action: "", blocker: "", type: "Product" });
    onRefresh();
  }

  async function deleteProject(id: string) {
    if (!confirm("Delete this project?")) return;
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
    setSelected(null);
    onRefresh();
  }

  async function createClickUpTask() {
    if (!newTask.trim() || !proj) return;
    setTaskStatus("loading");
    setTaskMsg("Creating task in ClickUp...");
    const res = await fetch("/api/clickup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskName: newTask, projectName: proj.name }),
    });
    const data = await res.json();
    if (data.url) {
      setTaskStatus("success");
      setTaskMsg(`Task created → ${data.url}`);
      setNewTask("");
    } else {
      setTaskStatus("error");
      setTaskMsg(data.error ?? "Could not create task. Check ClickUp config.");
    }
  }

  async function generateOKRs() {
    if (!proj) return;
    setGeneratingOKRs(true);
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "okrs", payload: { project: proj } }),
    });
    const data = await res.json();
    if (data.okrs) {
      onRefresh();
    }
    setGeneratingOKRs(false);
  }

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 m-0">Command center</h2>
          <p className="text-[13px] text-gray-500 mt-1">
            {projects.filter(p => p.type === "Product").length} products ·{" "}
            {projects.filter(p => p.type === "Project").length} projects
          </p>
        </div>
        <Btn onClick={() => setShowAdd(true)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          New item
        </Btn>
      </div>

      {/* Type filter */}
      <div className="flex gap-1.5 mb-6">
        {(["All", "Product", "Project"] as const).map(t => (
          <button
            key={t}
            onClick={() => setActiveType(t)}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
              activeType === t
                ? "bg-blue-800 text-white border-none"
                : "bg-transparent text-gray-500 border border-gray-200 hover:border-gray-400"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Phase summary */}
      <div className="grid grid-cols-4 gap-2.5 mb-6">
        {PHASES.map(s => (
          <div key={s} className="bg-gray-50 rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full" style={{ background: PHASE_DOT[s] }} />
              <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">{s}</span>
            </div>
            <div className="text-2xl font-semibold">{grouped[s]?.length ?? 0}</div>
          </div>
        ))}
      </div>

      {/* Add form */}
      {showAdd && (
        <Card className="mb-6 border-2 border-indigo-400">
          <div className="font-semibold text-[14px] mb-3">New item</div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Input label="Name" value={newP.name} onChange={e => setNewP(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Syndicord" />
            <Input label="Owner" value={newP.owner} onChange={e => setNewP(p => ({ ...p, owner: e.target.value }))} placeholder="Name or role" />
            <Input label="Next action" value={newP.next_action} onChange={e => setNewP(p => ({ ...p, next_action: e.target.value }))} placeholder="First step" />
            <Input label="Blocker" value={newP.blocker} onChange={e => setNewP(p => ({ ...p, blocker: e.target.value }))} placeholder="Any blockers?" />
            <Select label="Type" value={newP.type} onChange={e => setNewP(p => ({ ...p, type: e.target.value as ProjectType }))} options={[{ value: "Product", label: "Product" }, { value: "Project", label: "Project" }]} />
            <Select label="Status" value={newP.status} onChange={e => setNewP(p => ({ ...p, status: e.target.value as ProjectStatus }))} options={PHASES.map(s => ({ value: s, label: s }))} />
            <div className="col-span-2">
              <Input label="Description" value={newP.description} onChange={e => setNewP(p => ({ ...p, description: e.target.value }))} placeholder="Brief description" />
            </div>
          </div>
          <div className="flex gap-2">
            <Btn onClick={addProject} disabled={!newP.name.trim()}>Create</Btn>
            <Btn variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Btn>
          </div>
        </Card>
      )}

      {/* Kanban grid */}
      <div className="grid grid-cols-2 gap-3">
        {PHASES.map(status => (
          <div key={status}>
            <div className="flex items-center gap-1.5 mb-2">
              <span className="w-2 h-2 rounded-full" style={{ background: PHASE_DOT[status] }} />
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                {status} · {grouped[status]?.length ?? 0}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {(grouped[status] ?? []).length === 0 && (
                <div className="text-[12px] text-gray-400 py-1">None</div>
              )}
              {(grouped[status] ?? []).map(p => {
                const days = daysAgo(p.last_check_in);
                const needsCheckIn = p.status === "Launched" && (days === null || days > 14);
                return (
                  <Card
                    key={p.id}
                    onClick={() => openProject(p)}
                    style={{ border: selected?.id === p.id ? "2px solid #6366F1" : undefined }}
                  >
                    <div className="flex justify-between items-start mb-1.5">
                      <div className="text-[13px] font-semibold flex-1 pr-2">{p.name}</div>
                      <TypeTag type={p.type} />
                    </div>
                    <div className="text-[11px] text-gray-500 mb-2">{p.owner}</div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge status={p.status} />
                      {p.blocker && (
                        <span className="text-[11px] text-red-700 bg-red-50 rounded px-1.5 py-0.5">⚠ {p.blocker}</span>
                      )}
                      {needsCheckIn && (
                        <span className="text-[11px] text-orange-700 bg-orange-50 rounded px-1.5 py-0.5">Check-in due</span>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Detail panel */}
      {proj && (
        <Card className="mt-6 border-2 border-indigo-400">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-[16px] font-semibold m-0">{proj.name}</h3>
                <TypeTag type={proj.type} />
              </div>
              <div className="text-[12px] text-gray-500">{proj.description}</div>
            </div>
            <div className="flex gap-2">
              {!editMode && (
                <Btn variant="secondary" onClick={() => setEditMode(true)} className="text-[12px]">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  Edit
                </Btn>
              )}
              {editMode && (
                <Btn onClick={saveEdit} disabled={saving} className="text-[12px]">
                  {saving ? <Spinner /> : null} Save
                </Btn>
              )}
              <Btn variant="danger" onClick={() => deleteProject(proj.id)} className="text-[12px] !px-2">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
              </Btn>
              <Btn variant="secondary" onClick={() => setSelected(null)} className="text-[12px] !px-2">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </Btn>
            </div>
          </div>

          {/* Fields */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            {([
              ["Status", "status", "select"],
              ["Owner", "owner", "text"],
              ["Next action", "next_action", "text"],
              ["Blocker", "blocker", "text"],
            ] as [string, keyof Project, string][]).map(([label, key, type]) => (
              <div key={key}>
                <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1">{label}</div>
                {editMode ? (
                  type === "select" ? (
                    <Select
                      value={(editData[key] as string) ?? ""}
                      onChange={e => setEditData(d => ({ ...d, [key]: e.target.value }))}
                      options={PHASES.map(s => ({ value: s, label: s }))}
                    />
                  ) : (
                    <Input
                      value={(editData[key] as string) ?? ""}
                      onChange={e => setEditData(d => ({ ...d, [key]: e.target.value }))}
                      placeholder={label}
                    />
                  )
                ) : key === "status" ? (
                  <Badge status={proj.status} />
                ) : (
                  <div className="text-[13px]">{(proj[key] as string) || <span className="text-gray-400">—</span>}</div>
                )}
              </div>
            ))}
          </div>

          {/* OKRs */}
          <div className="border-t border-gray-100 pt-3 mb-3">
            <div className="flex justify-between items-center mb-2.5">
              <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">OKRs</div>
              <Btn variant="secondary" onClick={generateOKRs} disabled={generatingOKRs} className="text-[12px]">
                {generatingOKRs ? <Spinner /> : (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2z"/></svg>
                )}
                {generatingOKRs ? "Generating..." : proj.okrs?.length ? "Regenerate" : "Generate OKRs"}
              </Btn>
            </div>
            {proj.okrs?.length > 0 ? proj.okrs.map((o: OKR, i: number) => (
              <div key={i} className="bg-gray-50 rounded-lg p-3 mb-2">
                <div className="text-[13px] font-semibold mb-1.5">O{i + 1}: {o.objective}</div>
                {o.keyResults.map((kr: string, j: number) => (
                  <div key={j} className="text-[12px] text-gray-600 flex gap-1.5 mb-1">
                    <span className="text-indigo-500 font-semibold shrink-0">KR{j + 1}</span> {kr}
                  </div>
                ))}
              </div>
            )) : (
              <div className="text-[12px] text-gray-400">No OKRs yet — click generate above</div>
            )}
          </div>

          {/* Launch banners */}
          {proj.status === "Launched" && !proj.handoff_done && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex justify-between items-center mb-2.5">
              <div className="text-[13px] text-green-800">🚀 Ready for handoff</div>
              <Btn variant="success" className="text-[12px]" onClick={() => setSection("handoff")}>
                Go to handoff →
              </Btn>
            </div>
          )}
          {proj.status === "Launched" && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 flex justify-between items-center mb-2.5">
              <div className="text-[13px] text-indigo-800">📊 Track implementation health</div>
              <Btn variant="secondary" className="text-[12px] border-indigo-300 text-indigo-700" onClick={() => setSection("implementation")}>
                View →
              </Btn>
            </div>
          )}

          {/* ClickUp task */}
          <div className="border-t border-gray-100 pt-3">
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Create ClickUp task → {proj.name}
            </div>
            <div className="flex gap-2">
              <Input
                value={newTask}
                onChange={e => setNewTask(e.target.value)}
                placeholder="Describe the task..."
                onKeyDown={e => e.key === "Enter" && createClickUpTask()}
              />
              <Btn onClick={createClickUpTask} disabled={!newTask.trim() || taskStatus === "loading"}>
                {taskStatus === "loading" ? <Spinner /> : "Create"}
              </Btn>
            </div>
            {taskMsg && <StatusMsg msg={taskMsg} type={taskStatus ?? "info"} />}
          </div>
        </Card>
      )}
    </div>
  );
}
