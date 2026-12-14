import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { actingStudentId } from "@/lib/session";
import { withStateLock } from "@/lib/state-queue";
import { scoreInterest, type InterestAnswers } from "@/lib/engines/interest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/interest — one interest sitting (item id → 1..5). The score is
 * computed here, never trusted from the client; the latest attempt replaces
 * the previous one.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    student?: string;
    answers?: unknown;
  };
  const id = await actingStudentId(body.student);
  if (!id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const answers: InterestAnswers = {};
  if (body.answers && typeof body.answers === "object") {
    for (const [key, value] of Object.entries(body.answers as Record<string, unknown>)) {
      if (
        /^INT-[RIASEC]\d+$/.test(key) &&
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 1 &&
        value <= 5
      ) {
        answers[key] = value as 1 | 2 | 3 | 4 | 5;
      }
    }
  }
  if (Object.keys(answers).length < 6) {
    return NextResponse.json({ error: "answers_incomplete" }, { status: 400 });
  }

  const scores = scoreInterest(answers);
  await withStateLock(id, async () => {
    const state = await db.getStudentState(id);
    await db.saveStudentState(id, {
      ...state,
      interest: { answers, scores, takenAt: new Date().toISOString() },
    });
  });

  return NextResponse.json({ scores });
}
