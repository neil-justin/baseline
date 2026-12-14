"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { INTEREST_ITEMS } from "@/lib/fixtures/interest";

const SCALE = [
  { v: 5, label: "Strongly like" },
  { v: 4, label: "Like" },
  { v: 3, label: "Unsure" },
  { v: 2, label: "Dislike" },
  { v: 1, label: "Strongly dislike" },
];

/** One item per screen; Back moves freely; the last answer enables Save. */
export default function InterestSitting({ existing }: { existing: string | null }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const item = INTEREST_ITEMS[index];
  const answered = answers[item.id] != null;
  const complete = Object.keys(answers).length === INTEREST_ITEMS.length;
  const last = index === INTEREST_ITEMS.length - 1;

  function pick(value: number) {
    setAnswers((prev) => ({ ...prev, [item.id]: value }));
    if (!last) setIndex(index + 1);
  }

  async function save() {
    setPosting(true);
    setError(null);
    const res = await fetch("/api/interest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? "Could not save your answers.");
      setPosting(false);
      return;
    }
    router.push("/career");
    router.refresh();
  }

  return (
    <section className="sitting">
      <div className="sitting-bar">
        <span className="label num">
          {index + 1} of {INTEREST_ITEMS.length}
        </span>
        <span className="label num">
          {existing ? `Latest check ${existing} — this replaces it` : "First check"}
        </span>
      </div>

      <div className="panel sitting-card">
        <span className="q-skill-tag">{item.area}</span>
        <p className="q-stem" style={{ marginTop: 10 }}>
          {item.statement}
        </p>
        <div className="sitting-scale" role="group" aria-label="Rate this activity">
          {SCALE.map((option) => (
            <button
              key={option.v}
              type="button"
              aria-pressed={answers[item.id] === option.v}
              onClick={() => pick(option.v)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="sitting-foot">
          <button
            className="btn btn-ghost"
            type="button"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
          >
            Back
          </button>
          <button
            className="btn btn-primary"
            type="button"
            disabled={!complete || posting}
            onClick={save}
          >
            {posting ? "Saving…" : complete ? "Save profile" : `${Object.keys(answers).length}/${INTEREST_ITEMS.length} answered`}
          </button>
        </div>
        {!answered && (
          <p className="sitting-hint">Pick one to continue.</p>
        )}
        {error && <p className="sitting-err">{error}</p>}
      </div>
    </section>
  );
}
