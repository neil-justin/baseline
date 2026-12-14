import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireStudent } from "@/lib/session";
import InterestSitting from "./InterestSitting";
import { INTEREST_ITEMS } from "@/lib/fixtures/interest";
import "./interest.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Interest check — Baseline",
  description: "A short work-activity check; the result ranks the careers that fit you.",
};

/**
 * /interest — the corporate interest check, focused full screen (the
 * /onboarding group's chrome: no sidebar). Retakes replace the previous
 * profile; the latest attempt counts.
 */
export default async function InterestPage() {
  const profile = await requireStudent();
  const state = await db.getStudentState(profile.studentId);

  return (
    <div className="v7interest">
      <Link className="back" href="/career">
        <ArrowLeft size={14} aria-hidden="true" /> Back to Careers
      </Link>
      <section className="band">
        <div className="bandrow">
          <div className="who">
            <h1 className="t">What are you into?</h1>
            <p className="m">
              {INTEREST_ITEMS.length} quick items. No wrong answers — your latest check ranks the roles on Careers.
            </p>
          </div>
        </div>
      </section>
      <InterestSitting
        existing={
          state.interest
            ? new Date(state.interest.takenAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })
            : null
        }
      />
    </div>
  );
}
