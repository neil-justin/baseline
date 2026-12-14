import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { actingStudentId } from "@/lib/session";
import { markCourseDone, markCourseUndone } from "@/lib/actions";
import { withStateLock } from "@/lib/state-queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/course-done — {skill, done?} self-marked course completion
 * toggle (ADR 0007 step 8). done=true (default) closes the skill as
 * checked → SP rises; done=false reopens it → SP falls back.
 */
export async function POST(req: Request) {
  const body = await req.json();
  const id = await actingStudentId(body.student);
  if (!id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const result = await withStateLock(id, async () => {
    const state = await db.getStudentState(id);
    const applied =
      body.done === false
        ? markCourseUndone(state, String(body.skill ?? ""))
        : markCourseDone(state, String(body.skill ?? ""));
    if (!applied.error) await db.saveStudentState(id, applied.state);
    return applied;
  });
  return NextResponse.json(result.error ? { error: result.error } : { note: result.note });
}
