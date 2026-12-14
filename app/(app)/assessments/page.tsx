import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireStudent } from "@/lib/session";
import { INTEREST_AREAS, type InterestAreaLetter } from "@/lib/fixtures/interest";
import "./assessments.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Interest profile — Baseline",
  description: "Your RIASEC interest profile and the careers it points toward.",
};

const LABELS: Record<InterestAreaLetter, string> = {
  R: "Realistic",
  I: "Investigative",
  A: "Artistic",
  S: "Social",
  E: "Enterprising",
  C: "Conventional",
};

const DESCRIPTIONS: Record<InterestAreaLetter, string> = {
  R: "Practical, hands-on, tools and systems.",
  I: "Analytical, research, evidence and root cause.",
  A: "Creative, writing, visuals and design.",
  S: "People, helping, explaining and mediating.",
  E: "Leadership, pitching, negotiating and owning.",
  C: "Organized, records, checklists and schedules.",
};

export default async function AssessmentsPage() {
  const profile = await requireStudent();
  const state = await db.getStudentState(profile.studentId);
  const scores = state.interest?.scores;

  const ranked = scores
    ? [...INTEREST_AREAS]
        .map((letter) => ({ letter, score: scores[letter] }))
        .sort((a, b) => b.score - a.score)
    : [];

  return (
    <div className="v7dash">
      <section className="scoreband" aria-label="Interest profile">
        <div className="band">
          <div className="bandrow">
            <div className="who">
              <h1 className="t">Interest profile</h1>
              <div className="m">
                {state.interest
                  ? `Latest check, ${new Date(state.interest.takenAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.`
                  : "No interest check recorded yet."}
              </div>
            </div>
            {ranked.length > 0 && (
              <div className="bcell">
                <span className="label">Top areas</span>
                <span className="bval num">{ranked.slice(0, 3).map((r) => r.letter).join(" · ")}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="plancards">
        <div className="card">
          <div className="head">
            <b>RIASEC result</b>
            <span className="num">
              {ranked.length > 0 ? ranked.slice(0, 3).map((r) => LABELS[r.letter]).join(", ") : "—"}
            </span>
          </div>

          {ranked.length === 0 ? (
            <p className="lcap num">
              The interest check runs during onboarding.{" "}
              <Link className="foot-link" href="/onboarding">
                Take it now
              </Link>
            </p>
          ) : (
            <div className="ledger">
              {ranked.map(({ letter, score }) => (
                <div className="lrow" key={letter}>
                  <b>
                    {letter} · {LABELS[letter]}
                  </b>
                  <span className="lsub">{DESCRIPTIONS[letter]}</span>
                  <span className="chip c-blue">{score}</span>
                </div>
              ))}
            </div>
          )}
          <div className="lcap num">
            <p>Interests rank careers; they are not a competency verdict.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
