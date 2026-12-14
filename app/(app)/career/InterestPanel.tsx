"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { INTEREST_AREAS, type InterestAreaLetter } from "@/lib/fixtures/interest";

const LABELS: Record<InterestAreaLetter, string> = {
  R: "Realistic",
  I: "Investigative",
  A: "Artistic",
  S: "Social",
  E: "Enterprising",
  C: "Conventional",
};

/** The latest interest profile, with the door to the full-screen check. */
export default function InterestPanel({
  scores,
  takenAt,
}: {
  scores: Record<InterestAreaLetter, number> | null;
  takenAt: string | null;
}) {
  const ranked = scores
    ? [...INTEREST_AREAS]
        .map((letter) => ({ letter, score: scores[letter] }))
        .sort((a, b) => b.score - a.score)
    : [];

  return (
    <div className="card interest-card">
      <div className="head">
        <b>Interest profile</b>
        <span className="num">
          {ranked.length > 0
            ? `Latest ${takenAt ?? ""} · ${ranked.slice(0, 3).map((r) => r.letter).join(" · ")}`
            : "Not taken yet"}
        </span>
      </div>

      {ranked.length > 0 && (
        <div className="interest-areas">
          {ranked.map(({ letter, score }) => (
            <span className="chip c-blue" key={letter}>
              {letter} · {LABELS[letter]} {score}
            </span>
          ))}
        </div>
      )}

      <div className="interest-foot">
        <span>Interests rank the roles below; they are not a competency verdict.</span>
        <Link className="btn btn-ghost" href="/interest">
          {ranked.length > 0 ? "Retake the check" : "Take the check"}{" "}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
