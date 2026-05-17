-- Run this in your Supabase SQL editor: supabase.com → SQL Editor

create table if not exists projects (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  description   text default '',
  type          text check (type in ('Product', 'Project')) not null,
  status        text check (status in ('Planning', 'In Progress', 'Launched', 'On Hold')) default 'Planning',
  owner         text default '',
  next_action   text default '',
  blocker       text default '',
  okrs          jsonb default '[]',
  handoff_done  boolean default false,
  last_check_in date,
  created_at    timestamptz default now()
);

create table if not exists check_ins (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects(id) on delete cascade,
  date        date not null,
  notes       jsonb default '{}',
  created_at  timestamptz default now()
);

create table if not exists launch_kit_iterations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  type        text,
  iteration   integer default 1,
  content     text,
  created_at  timestamptz default now()
);

-- Disable RLS for single-user personal tool (enable + add policies for team use)
alter table projects disable row level security;
alter table check_ins disable row level security;
alter table launch_kit_iterations disable row level security;

-- Seed data (matches the JSX prototype)
insert into projects (name, description, type, status, owner, next_action, blocker, handoff_done, last_check_in) values
  ('Syndicord', 'Review syndication service connecting brand reviews across retail platforms', 'Product', 'Launched', 'Maria L.', 'Monitor Q2 adoption', '', false, null),
  ('Hijacker Process', 'Guide the team on steps to fend off hijackers from client listings', 'Project', 'In Progress', 'James T.', 'Finalize escalation steps', '', false, null),
  ('API Credentials Onboarding', 'Client-facing SOP for connecting Walmart API credentials via Dashna', 'Project', 'Launched', 'Sara K.', 'Track completion rates', '', true, '2026-05-02'),
  ('Q3 Reporting Automation', 'Automate weekly reporting for account managers across all clients', 'Project', 'Planning', 'You', 'Define data sources', 'No bandwidth', false, null)
on conflict do nothing;
