export type ProjectStatus = "Planning" | "In Progress" | "Launched" | "On Hold";
export type ProjectType = "Product" | "Project";

export interface OKR {
  objective: string;
  keyResults: string[];
}

export interface CheckIn {
  id: string;
  project_id: string;
  date: string;
  notes: Record<string, string>;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  type: ProjectType;
  status: ProjectStatus;
  owner: string;
  next_action: string;
  blocker: string;
  okrs: OKR[];
  handoff_done: boolean;
  last_check_in: string | null;
  created_at: string;
  check_ins?: CheckIn[];
}

export interface LaunchKitIteration {
  id: string;
  name: string;
  type: ProjectType;
  iteration: number;
  content: string;
  created_at: string;
}
