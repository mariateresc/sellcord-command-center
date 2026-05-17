import { NextRequest, NextResponse } from "next/server";
import {
  getImplementationSpaceId,
  findOrCreateList,
  createTask,
} from "@/lib/clickup";

export async function POST(req: NextRequest) {
  const { taskName, projectName } = await req.json();
  if (!process.env.CLICKUP_API_TOKEN) {
    return NextResponse.json({ error: "ClickUp not configured" }, { status: 400 });
  }
  try {
    const spaceId = await getImplementationSpaceId();
    const listId = await findOrCreateList(spaceId, projectName);
    const task = await createTask(listId, taskName);
    return NextResponse.json({ url: task.url });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ClickUp error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
