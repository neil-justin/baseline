import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { actingStudentId } from "@/lib/session";
import { markCourseDone } from "@/lib/actions";
import { withStateLock } from "@/lib/state-queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/course-done — {skill} self-marked course completion (ADR 0007
 * step 8). Closes the skill as checked → SP rises on next read.
 */
export async function POST(req: Request) {
  const body = await req.json();
  const id = await actingStudentId(body.student);
  if (!id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const result = await withStateLock(id, async () => {
    const state = await db.getStudentState(id);
    const applied = markCourseDone(state, String(body.skill ?? ""));
    if (!applied.error) await db.saveStudentState(id, applied.state);
    return applied;
  });
  return NextResponse.json(result.error ? { error: result.error } : { note: result.note });
}
