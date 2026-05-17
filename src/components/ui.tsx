"use client";

import { ProjectStatus, ProjectType } from "@/types";
import { ReactNode, ButtonHTMLAttributes } from "react";

const STATUS_STYLES: Record<ProjectStatus, { bg: string; text: string; dot: string }> = {
  Planning:    { bg: "#EEF2FF", text: "#3730A3", dot: "#6366F1" },
  "In Progress": { bg: "#FFF7ED", text: "#9A3412", dot: "#F97316" },
  Launched:    { bg: "#F0FDF4", text: "#166534", dot: "#22C55E" },
  "On Hold":   { bg: "#FFF1F2", text: "#9F1239", dot: "#F43F5E" },
};

const TYPE_STYLES: Record<ProjectType, { color: string; bg: string; label: string }> = {
  Product: { color: "#7C3AED", bg: "#F5F3FF", label: "Product" },
  Project: { color: "#0369A1", bg: "#F0F9FF", label: "Project" },
};

export function Badge({ status }: { status: ProjectStatus }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.Planning;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
      style={{ background: s.bg, color: s.text }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.dot }} />
      {status}
    </span>
  );
}

export function TypeTag({ type }: { type: ProjectType }) {
  const m = TYPE_STYLES[type] ?? TYPE_STYLES.Project;
  return (
    <span
      className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold"
      style={{ background: m.bg, color: m.color }}
    >
      {type === "Product" ? (
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
      ) : (
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>
      )}
      {m.label}
    </span>
  );
}

export function Card({
  children,
  className = "",
  onClick,
  style,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}) {
  return (
    <div
      onClick={onClick}
      style={style}
      className={`bg-white border border-gray-100 rounded-xl p-4 ${onClick ? "cursor-pointer hover:border-indigo-300 transition-colors" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

type BtnVariant = "primary" | "secondary" | "success" | "danger";

export function Btn({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  const base = "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
  const variants: Record<BtnVariant, string> = {
    primary: "bg-blue-800 text-white border-0",
    secondary: "bg-transparent text-gray-700 border border-gray-200 hover:border-gray-400",
    success: "bg-green-800 text-white border-0",
    danger: "bg-red-600 text-white border-0",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Input({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <div className={label ? "flex flex-col gap-1" : ""}>
      {label && <label className="text-[12px] text-gray-500 font-medium">{label}</label>}
      <input
        {...props}
        className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-[13px] bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-300"
      />
    </div>
  );
}

export function Select({
  label,
  options,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div className={label ? "flex flex-col gap-1" : ""}>
      {label && <label className="text-[12px] text-gray-500 font-medium">{label}</label>}
      <select
        {...props}
        className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-[13px] bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-300"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Textarea({
  label,
  rows = 4,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <div className={label ? "flex flex-col gap-1" : ""}>
      {label && <label className="text-[12px] text-gray-500 font-medium">{label}</label>}
      <textarea
        rows={rows}
        {...props}
        className="w-full rounded-lg border border-gray-200 px-2.5 py-2 text-[13px] bg-white text-gray-900 resize-vertical focus:outline-none focus:ring-2 focus:ring-blue-300 leading-relaxed"
      />
    </div>
  );
}

export function StatusMsg({
  msg,
  type = "info",
}: {
  msg: string;
  type?: "info" | "success" | "error" | "loading";
}) {
  if (!msg) return null;
  const styles = {
    info:    "bg-indigo-50 text-indigo-800",
    success: "bg-green-50 text-green-800",
    error:   "bg-red-50 text-red-800",
    loading: "bg-orange-50 text-orange-800",
  };
  return (
    <div className={`rounded-lg px-3.5 py-2.5 text-[13px] mt-2 ${styles[type]}`}>
      {msg}
    </div>
  );
}

export function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
    </svg>
  );
}
