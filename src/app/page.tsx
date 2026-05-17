"use client";

import { useState, useEffect, useCallback } from "react";
import Dashboard from "@/components/Dashboard";
import LaunchKit from "@/components/LaunchKit";
import SOPGenerator from "@/components/SOPGenerator";
import ImplementationReview from "@/components/ImplementationReview";
import Handoff from "@/components/Handoff";
import { Project } from "@/types";

const NAV = [
  { id: "dashboard", label: "Dashboard", emoji: "⚡" },
  { id: "launch-kit", label: "Launch kit", emoji: "🚀" },
  { id: "sop-generator", label: "SOP generator", emoji: "📄" },
  { id: "implementation", label: "Implementation", emoji: "📊" },
  { id: "handoff", label: "Handoff", emoji: "🤝" },
];

const PASS_KEY = "sellcord_auth";

function LoginGate({ onAuth }: { onAuth: () => void }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const correct = process.env.NEXT_PUBLIC_APP_PASSWORD ?? "sellcord2026";
    if (pw === correct) {
      sessionStorage.setItem(PASS_KEY, "1");
      onAuth();
    } else {
      setError("Incorrect password");
      setPw("");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white border border-gray-100 rounded-2xl p-8 w-80 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 bg-blue-800 rounded-lg flex items-center justify-center text-white text-lg">⚡</div>
          <div>
            <div className="font-semibold text-[15px]">SellCord</div>
            <div className="text-[11px] text-gray-500">Command center</div>
          </div>
        </div>
        <form onSubmit={submit}>
          <input
            type="password"
            value={pw}
            onChange={e => { setPw(e.target.value); setError(""); }}
            placeholder="Password"
            autoFocus
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[14px] mb-3 focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
          {error && <div className="text-[12px] text-red-600 mb-2">{error}</div>}
          <button
            type="submit"
            className="w-full bg-blue-800 text-white rounded-lg py-2 text-[14px] font-medium cursor-pointer hover:bg-blue-900 transition-colors"
          >
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(false);
  const [checked, setChecked] = useState(false);
  const [section, setSection] = useState("dashboard");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem(PASS_KEY);
    if (stored === "1") setAuthed(true);
    setChecked(true);
  }, []);

  const fetchProjects = useCallback(async () => {
    setLoadingProjects(true);
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(Array.isArray(data) ? data : []);
      }
    } catch {
      // Supabase not configured — use empty state
    }
    setLoadingProjects(false);
  }, []);

  useEffect(() => {
    if (authed) fetchProjects();
  }, [authed, fetchProjects]);

  if (!checked) return null;
  if (!authed) return <LoginGate onAuth={() => setAuthed(true)} />;

  return (
    <div className="max-w-[960px] mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-800 rounded-lg flex items-center justify-center text-white text-[17px]">⚡</div>
          <div>
            <div className="font-semibold text-[15px] text-gray-900">SellCord command center</div>
            <div className="text-[11px] text-gray-500">Director of Implementation · ClickUp + Google Drive</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-[12px] text-gray-400">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </div>
          <button
            onClick={() => { sessionStorage.removeItem(PASS_KEY); setAuthed(false); }}
            className="text-[11px] text-gray-400 hover:text-gray-600 cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Nav */}
      <div className="flex gap-0 border-b border-gray-200 mb-6 overflow-x-auto">
        {NAV.map(n => (
          <button
            key={n.id}
            onClick={() => setSection(n.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium cursor-pointer whitespace-nowrap transition-all border-b-2 -mb-px bg-transparent ${
              section === n.id
                ? "border-blue-800 text-blue-800"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <span>{n.emoji}</span>
            {n.label}
          </button>
        ))}
      </div>

      {/* Loading indicator */}
      {loadingProjects && (
        <div className="text-[12px] text-gray-400 mb-3">Loading...</div>
      )}

      {/* Sections */}
      {section === "dashboard" && (
        <Dashboard projects={projects} onRefresh={fetchProjects} setSection={setSection} />
      )}
      {section === "launch-kit" && <LaunchKit />}
      {section === "sop-generator" && <SOPGenerator />}
      {section === "implementation" && (
        <ImplementationReview projects={projects} onRefresh={fetchProjects} />
      )}
      {section === "handoff" && (
        <Handoff projects={projects} onRefresh={fetchProjects} />
      )}
    </div>
  );
}
