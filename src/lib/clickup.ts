const BASE = "https://api.clickup.com/api/v2";

async function cu(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      Authorization: process.env.CLICKUP_API_TOKEN!,
      "Content-Type": "application/json",
      ...(opts.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`ClickUp ${res.status}: ${await res.text()}`);
  return res.json();
}

export async function getImplementationSpaceId(): Promise<string> {
  const { teams } = await cu("/team");
  for (const team of teams) {
    const { spaces } = await cu(`/team/${team.id}/space`);
    const impl = spaces.find(
      (s: { name: string }) =>
        s.name.toLowerCase() === "implementation"
    );
    if (impl) return impl.id;
  }
  throw new Error("Implementation space not found in ClickUp");
}

export async function findOrCreateList(
  spaceId: string,
  listName: string
): Promise<string> {
  const { lists } = await cu(`/space/${spaceId}/list`);
  const existing = lists.find(
    (l: { name: string }) => l.name === listName
  );
  if (existing) return existing.id;
  const created = await cu(`/space/${spaceId}/list`, {
    method: "POST",
    body: JSON.stringify({ name: listName }),
  });
  return created.id;
}

export async function createTask(
  listId: string,
  name: string
): Promise<{ id: string; url: string }> {
  const task = await cu(`/list/${listId}/task`, {
    method: "POST",
    body: JSON.stringify({ name }),
  });
  return { id: task.id, url: task.url };
}
