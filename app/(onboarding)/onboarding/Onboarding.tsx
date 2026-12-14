"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { SegRubricBar } from "@/components/instrument";
import { Skeleton, SkeletonBlock } from "@/components/skeleton";
import { CAREERS, TRACKS, TRACK_LABELS, trackLabelOf } from "@/lib/fixtures/catalog";
import { RESOURCES } from "@/lib/fixtures/resources";
import { canonProgramsOf } from "@/lib/fixtures/programs";
import { INTEREST_ITEMS } from "@/lib/fixtures/interest";
import { degreeGateAllows } from "@/lib/degree-gate";
import {
  scoreInterest,
  rankCareers,
  lowConfidence,
  type InterestAnswers,
} from "@/lib/engines/interest";
import { openSkills, stageOne } from "@/lib/engines/gaps";
import { WEIGHTS } from "@/lib/engines/score";
import { TRACK_TAGLINES } from "./banks";
import type { Career, Goal } from "@/lib/types";
import {
  clearDraft,
  loadDraft,
  saveDraft,
  type DraftStep,
  type OnboardingDraft,
} from "@/lib/onboarding-draft";

/**
 * Onboarding ①–⑤ — one client-side stepper (funnel rework, 2026-11-06).
 * Screens: strand (①a track pick) → program (①b full-screen program select) →
 *   branch →
 *   yes  → program-gated career picker (commit AT PICK) →
 *   no   → RIASEC quiz, 18 items, one per screen → ranked top-3 cards →
 * SKILLS: QuestionCard verification ladders on ALL core-tier skills of the
 *   picked career (no claims step, no cap; ladder skills run their 3 rungs;
 *   legacy skills keep their banked single item) →
 * ASSESS: the NACE instrument as a flat one-card cadence (2026-11-06) —
 *   42 cards total (per competency: 4 Likert statement cards then its 2
 *   verification MCQ cards), one QuestionCard-style card per screen with
 *   a persistent "COMPETENCY n OF 7 · title" sub-label + "QUESTION k OF
 *   42" counter, Back crossing competency boundaries naturally, ONE
 *   final POST /api/assessment (payload byte-same) →
 * the career pick commits AND stamps onboarding finished
 *   (POST /api/onboarding/finish — the stamp the retired goal
 *   step carried) → reveal (starting-line copy).
 *
 * Evidence states per product truth: Likert ratings alone → CLAIMED; a
 * competency is VERIFIED ⇔ BOTH of its MCQs are answered correctly in the
 * LATEST FULL attempt — one server write (POST /api/assessment) at the end
 * of page 7; retakes overwrite (latest counts, Round 7 lock). The
 * client-side keys drive the immediate per-item feedback only — the result
 * screen reads the SERVER's grade.
 *
 * Autosave + re-entry: every step patches a per-student localStorage draft
 * (lib/onboarding-draft.ts, schema v2 — the Assess autosave drafts the
 * running card index; a legacy v1 draft's answers still restore while its
 * page index is dropped and the running card is re-derived). A returning student gets the slim
 * restore banner under the stepper: Continue jumps to the saved step with
 * its state restored; start over POSTs /api/onboarding/reset (confirm:
 * "RESET") and wipes the draft.
 */

type Screen = DraftStep;

const STEP_OF: Record<Screen, number> = {
  strand: 1,
  program: 1,
  branch: 2,
  careers: 2,
  quiz: 2,
  cards: 2,
  reveal: 3,
};
const STEP_LABELS = ["Background", "Career", "Starting line"];

/** Steps whose state the restore banner can actually rebuild. Screens that
 * need a server round-trip artifact (the NACE grade) fall back in restore. */
const RESUMABLE: Screen[] = [
  "strand",
  "program",
  "branch",
  "careers",
  "quiz",
  "cards",
  "reveal",
];

/* the 5-point interest chips (item scale, lib/fixtures/interest.ts semantics:
 * 5 = strongly like … 1 = strongly dislike; the engine nets v−3) */
const INTEREST_SCALE: { v: number; label: string }[] = [
  { v: 5, label: "Strongly like" },
  { v: 4, label: "Like" },
  { v: 3, label: "Unsure" },
  { v: 2, label: "Dislike" },
  { v: 1, label: "Strongly dislike" },
];

const getCareer = (id: string): Career | null => CAREERS.find((c) => c.id === id) ?? null;

/** GET /api/state payload (frozen read-only endpoint). */
interface StateView {
  state: {
    id: string;
    name: string;
    yearLevel: string;
    track: string;
    careerId: string | null;
    bars: Record<string, { source: string }>;
    goals: Goal[];
    stageOneDone: number;
  };
  career: Career | null;
  score: { sp: number; tp: number; ar: number | null; cc: number; total: number } | null;
}

export default function Onboarding({
  studentId,
  program: initialProgram,
}: {
  studentId: string;
  program: string | null;
}) {
  /* retake mode retired 2026-11-18: the in-funnel retake redirect moved to
     the focused /assessment route (page.tsx), so the funnel is first-run
     only — the dead `retake` prop and its branches were removed 2026-11-20. */
  const [screen, setScreen] = useState<Screen>("strand");

  /* step ① Background: the track, then the program dropdown (it appears once
     the track is picked, filtered to that track's canon programs) */
  const [strand, setStrand] = useState<string | null>(null);
  const [program, setProgram] = useState<string>(initialProgram ?? "");

  /* step ② Career: the RIASEC quiz (int answers) → the ranked cards → the
     pick-time commit */
  const [interest, setInterest] = useState<Record<string, number>>({});
  const [qi, setQi] = useState(0);
  const [careerId, setCareerId] = useState<string | null>(null);

  /* the commit-POST flight (user deferral 2026-11-06: the cards screen
   * holds its skeleton over the grid while /api/career is in flight,
   * then walks on) */
  const [committing, setCommitting] = useState(false);
  /* the restore banner (re-entry) — `null` = draft still un-read; the banner
   * renders NOTHING until the localStorage check has resolved (fix 2026-11-06:
   * no flash on plain reload) */
  const [restored, setRestored] = useState<OnboardingDraft | null>(null);
  const [draftResolved, setDraftResolved] = useState(false);
  /* reveal */
  const [view, setView] = useState<StateView | null>(null);
  const [armed, setArmed] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const career = careerId ? getCareer(careerId) : null;
  const trackCount = (t: string) => CAREERS.filter((c) => c.track === t).length;
  /** the program gate — the Background pick (empty program feeds no gate) */
  const gate = (c: Career) => degreeGateAllows(program, c.degreeMap);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    []
  );

  /* ---- re-entry: the draft banner ---- */
  useEffect(() => {
    const draft = loadDraft(studentId) ?? null;
    setRestored(draft);
    setDraftResolved(true); // held hidden until this resolves — no reload flash
  }, [studentId]);

  /* ---- autosave: every step patches the draft (per student) ---- */
  useEffect(() => {
    if (!strand && !careerId) return; // nothing worth restoring yet
    saveDraft(studentId, {
      step: screen,
      track: strand ?? undefined,
      program: program || undefined,
      careerId: careerId ?? undefined,
      interest: Object.keys(interest).length ? interest : undefined,
    });
  }, [
    studentId,
    screen,
    strand,
    program,
    careerId,
    interest,
  ]);

  function go(next: Screen) {
    setScreen(next);
  }

  function back(target: Screen) {
    setScreen(target);
  }

  /* ---- restore banner actions ---- */

  function continueDraft() {
    const d = restored;
    if (!d) return;
    setStrand(d.track ?? null);
    setProgram(d.program ?? "");
    if (d.careerId) setCareerId(d.careerId);
    setInterest(d.interest ?? {});
    setQi(Math.max(INTEREST_ITEMS.findIndex((it) => !((d.interest ?? {})[it.id] != null)), 0));

    const answers = d.interest ?? {};
    const allAnswered = INTEREST_ITEMS.every((it) => answers[it.id] != null);
    let target: DraftStep = RESUMABLE.includes(d.step) ? d.step : d.careerId ? "reveal" : "careers";
    if (target === "quiz" && allAnswered) target = "cards";
    if ((target === "careers" || target === "quiz" || target === "cards") && d.careerId) {
      target = "reveal";
    }
    setRestored(null);
    setScreen(target);
  }

  async function startOver() {
    try {
      await fetch("/api/onboarding/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student: studentId, confirm: "RESET" }),
      });
    } catch {
      /* offline → the local wipe still gives a fresh funnel */
    }
    clearDraft(studentId);
    setRestored(null);
    setStrand(null);
    setProgram(initialProgram ?? "");
    setCareerId(null);
    setInterest({});
    setQi(0);
    setView(null);
    setScreen("strand");
  }

  /* ---- step ① Background ---- */

  function backgroundContinue() {
    if (!strand || !program) return;
    go("branch");
  }

  /* ---- step ② no-branch · the RIASEC quiz: one tap = answer + advance ---- */

  function pickInterest(itemId: string, v: number) {
    setInterest({ ...interest, [itemId]: v });
    if (qi + 1 >= INTEREST_ITEMS.length) {
      go("cards"); // computed immediately — no skeleton round (deferred)
    } else {
      setQi(qi + 1);
    }
  }

  /** the computed ranking — gate FIRST (lib/degree-gate.ts semantics via the
   *  shared predicate), RIASEC order only; canon roster order breaks ties. */
  function suggestionResults() {
    if (!strand) return { top: [], low: false };
    const scores = scoreInterest(
      Object.fromEntries(
        Object.entries(interest).filter(([, v]) => v >= 1 && v <= 5)
      ) as InterestAnswers
    );
    const trackCareers = CAREERS.filter((c) => c.track === strand);
    return {
      top: rankCareers(scores, trackCareers, gate).slice(0, 3),
      low: lowConfidence(scores),
    };
  }

  /* ---- the pick-time commit — BOTH career branches call the SAME commit
   *      the moment a card is chosen (kills the stale-pick bug: the back
   *      button can no longer leave the dashboard without the pick) ---- */

  async function commitCareer(id: string) {
    setCareerId(id);
    saveDraft(studentId, { step: "reveal", careerId: id });
    setCommitting(true);
    try {
      const res = await fetch("/api/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ careerId: id, track: strand ?? undefined, program: program || undefined, interest }),
      });
      if (!res.ok && !/already/i.test(await res.text().catch(() => ""))) {
        console.warn("career commit failed", res.status);
      }
      /* the pick completes onboarding — stamp it here (the retired
         goal step carried the stamp via /api/goal + finish) */
      fetch("/api/onboarding/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student: studentId }),
      }).catch(() => {});
    } catch {
      /* offline store is the demo — the draft keeps the funnel walkable */
    } finally {
      setCommitting(false);
      go("reveal");
    }
  }

  /* ---- reveal — every number fetched/engine-derived, never painted ---- */
  useEffect(() => {
    if (screen !== "reveal" || view) return;
    fetch("/api/state")
      .then((r) => r.json())
      .then((data: StateView) => setView(data))
      .catch(() => {});
  }, [screen, view]);

  useEffect(() => {
    if (!view) return;
    timers.current.push(setTimeout(() => setArmed(true), 350));
  }, [view]);

  const step = STEP_OF[screen];

  /* audit round 2026-11-06: on narrow screens the steps strip scrolls —
     keep the CURRENT step in view wherever the walk lands (cards/
     reveal screens sit off-canvas at 390 otherwise). DOM-only, layout-property
     free (scrollLeft is the strip's own scroll — CLS-contract safe). */
  useEffect(() => {
    const strip = document.querySelector<HTMLElement>(".ob-steps-strip");
    if (!strip) return;
    const now = strip.querySelector<HTMLElement>(".ob-step.now");
    if (now && strip.scrollWidth > strip.clientWidth) {
      const target = now.offsetLeft - strip.clientWidth / 2 + now.offsetWidth / 2;
      strip.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
    }
  }, [step]);

  const trackPrograms = strand ? canonProgramsOf(strand) : [];

  return (
    <div className="v7ob">
      {/* OB-0 · the header band — names the surface + the 5-step instrument */}
      <header className="ob-band">
        <div className="ob-band-in">
          <div className="ob-band-who">
            <span className="ob-band-name">Getting started</span>
            <span className="ob-band-meta">
              Three short steps — a few minutes.
            </span>
          </div>
          <nav className="ob-steps-strip" aria-label="Onboarding steps" data-now={step}>
            {STEP_LABELS.map((l, i) => {
              const idx = i + 1;
              const cls = idx === step ? "now" : idx < step ? "done" : "todo";
              return (
                <span key={l} className={`ob-step ${cls}`}>
                  <span className="ob-step-num" aria-hidden="true">
                    {idx < step ? <Check size={12} aria-hidden="true" /> : idx}
                  </span>
                  <span className="ob-step-label">{l}</span>
                </span>
              );
            })}
          </nav>
        </div>
      </header>

      {/* re-entry banner — in-flow pill between the header band and the
          page content (no fixed pinning → never overlaps other text);
          dismiss hides it for the session only (the draft survives and
          re-offers on the next visit) */}
      {draftResolved && restored && (
        <div className="ob-restore" role="status">
          <span className="ob-restore-line">
            Progress from{" "}
            <b>{new Date(restored.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</b>{" "}
            restored — Continue where you left off, or start over.
          </span>
          <div className="ob-restore-ctas">
            <button className="btn btn-primary" type="button" onClick={continueDraft}>
              Continue
            </button>
            <button className="ob-quiet" type="button" onClick={startOver}>
              start over
            </button>
            <button
              className="ob-restore-close"
              type="button"
              aria-label="Dismiss restore notice"
              onClick={() => setRestored(null)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="shell ob-shell">
        {/* screen-entrance wrapper — keyed on the screen so each Next/Back
            step re-runs the 140ms fade/slide (fix 2026-11-06); inside the
            Assess step the key extends to the running card so each card
            move animates too (one-card cadence, 2026-11-06) */}
        <div className="ob-anim" key={screen}>
        {/* ============ ①a Background · the track pick ============ */}
        {screen === "strand" && (
          <section className="ob-screen wide">
            <div className="screen-head">
              <h1>What track are you in?</h1>
            </div>
            <div className="strand-grid">
              {TRACKS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`panel strand-card ${strand === t ? "sel" : ""}`}
                  onClick={() => { setStrand(t); go("program"); }}
                >
                  <span className="t-name">{TRACK_LABELS[t]}</span>
                  <span className="t-tag">{TRACK_TAGLINES[t]}</span>
                  <span className="t-count">{trackCount(t)} careers mapped</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ============ ①b Background · the program pick (own step) ============ */}
        {screen === "program" && strand && (
          <section className="ob-screen">
            <button className="ob-back" onClick={() => back("strand")}>
              <ArrowLeft size={14} aria-hidden="true" /> Back
            </button>
            <div className="screen-head" style={{ marginTop: 12 }}>
              <h1>Your program</h1>
              <p>Careers are mapped to programs — pick yours to see the ones you can start from.</p>
            </div>
            <div className="panel ob-program">
              <div style={{ padding: "28px" }}>
                <label className="q-skill-tag" htmlFor="ob-program">
                  Program
                </label>
                <select
                  id="ob-program"
                  className="ob-select num"
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                >
                  <option value="">Pick your program…</option>
                  {trackPrograms.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <p className="ob-note" style={{ marginTop: 12 }}>
                  You can change this later in Profile → Account.
                </p>
              </div>
            </div>
            <div className="ob-ctas">
              <button className="btn btn-primary" disabled={!program} onClick={backgroundContinue}>
                Continue
              </button>
            </div>
          </section>
        )}

        {/* ============ ② Career-in-mind branch (copy unchanged) ============ */}
        {screen === "branch" && (
          <section className="ob-screen wide">
            <button className="ob-back" onClick={() => back("program")}>
              <ArrowLeft size={14} aria-hidden="true" /> Back
            </button>
            <div className="screen-head" style={{ marginTop: 12 }}>
              <h1>Do you have a career in mind?</h1>
            </div>
            <div className="ob-branch">
              <button className="panel card" type="button" onClick={() => go("careers")}>
                <h3>Yes — I know what I want to do</h3>
                <p className="branch-sub">
                  {program
                    ? `See the careers mapped to ${program}, and pick one.`
                    : "See the careers in your track, and pick one."}
                </p>
                <ArrowRight className="branch-arrow" size={20} aria-hidden="true" />
              </button>
              <button className="panel card" type="button" onClick={() => { setQi(0); go("quiz"); }}>
                <h3>No — help me figure it out</h3>
                <p className="branch-sub">
                  Answer {INTEREST_ITEMS.length} short statements — we&apos;ll rank careers by how
                  you answer.
                </p>
                <ArrowRight className="branch-arrow" size={20} aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* ============ ② yes-branch · program-gated picker (commit at pick) ============ */}
        {screen === "careers" && strand && (() => {
          const gated = CAREERS.filter((c) => c.track === strand && gate(c));
          /* user deferral 2026-11-06: while the commit POST is in flight,
             the card grid holds a mirror skeleton (fix 1 card anatomy)
             instead of a dead tap */
          if (committing) {
            return (
              <section className="ob-screen" aria-live="polite" aria-busy="true">
                {/* pre-shaped for the INCOMING screen — the commit's
                    destination is the reveal, not the picker grid */}
                <div className="skel-head">
                  <Skeleton />
                  <Skeleton />
                </div>
                <SkeletonBlock lines={6} className="skel-single" />
                <SkeletonBlock lines={4} className="skel-single" />
                <div className="ob-ctas">
                  <Skeleton className="skel-pill" />
                </div>
              </section>
            );
          }
          return (
          <section className={`ob-screen${gated.length <= 2 ? " ob-solo" : " wide"}`}>
            <button className="ob-back" onClick={() => back("branch")}>
              <ArrowLeft size={14} aria-hidden="true" /> Back
            </button>
            <div className="screen-head" style={{ marginTop: 12 }}>
              <h1>Careers that map to {program}.</h1>
            </div>
            {/* the picker rides the SAME card anatomy + grid as the
                ranked-cards screen (name → summary → ruled footer:
                core-skill count + Choose pill) */}
            <div className={`ob-cards${gated.length <= 2 ? " ob-cards-solo" : ""}`}>
              {gated.map((c) => {
                const core = c.skills.filter((s) => s.tier === "core");
                return (
                <button
                  key={c.id}
                  type="button"
                  className="panel card"
                  aria-label={`Choose ${c.name}`}
                  onClick={() => commitCareer(c.id)}
                >
                  <h3>{c.name}</h3>
                  <p className="c-line">{c.roleSummary}</p>
                  <div className="c-chips">
                    {core.slice(0, 3).map((s) => (
                      <span key={s.name} className="chip c-grey">{s.name}</span>
                    ))}
                    {core.length > 3 && <span className="chip c-grey">+{core.length - 3} more</span>}
                  </div>
                  <div className="c-foot">
                    <p className="c-line c-skills">
                      <b>{core.length} core skills</b> to build
                    </p>
                    <span className="c-go" aria-hidden="true">
                      <ArrowRight size={18} />
                    </span>
                  </div>
                </button>
                );
              })}
            </div>
            {gated.length === 0 && (
              <p className="ob-note">
                No mapped career for {program} yet. You can still browse all careers and switch later.
              </p>
            )}
            <div className="ob-links">
              <Link className="link-sub" href="/career">
                See more careers for {trackLabelOf(strand)}
              </Link>
            </div>
          </section>
          );
        })()}

        {/* ============ ② no-branch · RIASEC quiz, one item per screen ============ */}
        {screen === "quiz" && INTEREST_ITEMS[qi] && (
          <section className="ob-screen">
            <button
              className="ob-back"
              onClick={() => {
                if (qi > 0) {
                  setQi(qi - 1);
                } else {
                  back("branch");
                }
              }}
            >
              <ArrowLeft size={14} aria-hidden="true" /> Back
            </button>
            <div className="screen-head" style={{ marginTop: 12 }}>
              <h1>Time to figure out what fits.</h1>
              {qi === 0 && (
                <p>
                  No right or wrong answers — what you enjoy. {INTEREST_ITEMS.length} statements, about
                  three minutes.
                </p>
              )}
            </div>
            <div
              className="ob-progbar num"
              role="progressbar"
              aria-valuenow={qi + 1}
              aria-valuemin={1}
              aria-valuemax={INTEREST_ITEMS.length}
              aria-label="Quiz progress"
            >
              <span style={{ width: `${((qi + 1) / INTEREST_ITEMS.length) * 100}%` }} />
            </div>
            <div className="panel ob-quizcard">
              <span className="q-skill-tag">Statement {qi + 1} of {INTEREST_ITEMS.length}</span>
              <p className="q-stem" style={{ marginTop: 10 }}>
                {INTEREST_ITEMS[qi].statement}
              </p>
              <div className="q-opts" style={{ marginTop: 22 }}>
                {INTEREST_SCALE.map((o) => (
                  <button
                    key={o.v}
                    className="opt"
                    type="button"
                    aria-pressed={interest[INTEREST_ITEMS[qi].id] === o.v}
                    onClick={() => pickInterest(INTEREST_ITEMS[qi].id, o.v)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ============ ② ranked top-3 cards + pick ============ */}
        {screen === "cards" && strand && (() => {
          /* fix 4 (2026-11-06): the ranked branch ALSO holds the mirror
             skeleton while its pick's commit POST runs — no blank gap */
          if (committing) {
            return (
              <section className="ob-screen" aria-live="polite" aria-busy="true">
                {/* same: the ranked pick's commit walks to the reveal,
                    so its skeleton is the reveal shape, not the card grid */}
                <div className="skel-head">
                  <Skeleton />
                  <Skeleton />
                </div>
                <SkeletonBlock lines={6} className="skel-single" />
                <SkeletonBlock lines={4} className="skel-single" />
                <div className="ob-ctas">
                  <Skeleton className="skel-pill" />
                </div>
              </section>
            );
          }
          const { top } = suggestionResults();
          const solo = top.length <= 2;
          return (
            <section className={`ob-screen${solo ? " ob-solo" : " wide"}`}>
              <button className="ob-back" onClick={() => back("branch")}>
                <ArrowLeft size={14} aria-hidden="true" /> Back
              </button>
              <div className="screen-head" style={{ marginTop: 12 }}>
                <h1>Careers that fit how you answered</h1>
              </div>
              <div className={`ob-cards${solo ? " ob-cards-solo" : ""}`}>
                {top.map((r, i) => {
                  const c = getCareer(r.careerId);
                  if (!c) return null;
                  const core = c.skills.filter((s) => s.tier === "core");
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className="panel card"
                      aria-label={`Choose ${c.name}`}
                      onClick={() => commitCareer(c.id)}
                    >
                      <div className="card-title-row">
                        <span className="sr-only">Rank {i + 1}. </span>
                        <h3>{c.name}</h3>
                        {top.length > 1 && (
                          <span className="ob-rank num" aria-hidden="true">
                            {i + 1}
                          </span>
                        )}
                      </div>
                      <p className="c-line">{c.roleSummary}</p>
                      <div className="c-chips">
                        {core.slice(0, 3).map((s) => (
                          <span key={s.name} className="chip c-grey">{s.name}</span>
                        ))}
                        {core.length > 3 && <span className="chip c-grey">+{core.length - 3} more</span>}
                      </div>
                      <div className="c-foot">
                        <p className="c-line c-skills">
                          <b>{core.length} core skills</b> to build
                        </p>
                        <span className="c-go" aria-hidden="true">
                          <ArrowRight size={18} />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="ob-links">
                <Link className="link-sub" href="/career">
                  See more careers for {trackLabelOf(strand)}
                </Link>
              </div>
            </section>
          );
        })()}

        {/* ============ reveal ============ */}
        {screen === "reveal" && view?.career && view.score && (
          <Reveal view={view} armed={armed} studentId={studentId} />
        )}
        {screen === "reveal" && !(view?.career && view.score) && (
          <section className="ob-screen" aria-live="polite" aria-busy="true">
            {/* user deferral 2026-11-06: skeleton while /api/state loads
                (and in the offline-catch case) — mirrors the reveal's
                head + readout panel + pathway panel + CTAs */}
            <div className="skel-head">
              <Skeleton />
              <Skeleton />
            </div>
            <SkeletonBlock lines={6} className="skel-single" />
            <SkeletonBlock lines={4} className="skel-single" />
            <div className="ob-ctas">
              <Skeleton className="skel-pill" />
            </div>
          </section>
        )}
        </div>
      </div>
    </div>
  );
}

/* ---------- ⑤ reveal (computed from the fetched /api/state view) ---------- */

function Reveal({
  view,
  armed,
  studentId,
}: {
  view: StateView;
  armed: boolean;
  studentId: string;
}) {
  const { state, career, score } = view;
  if (!career || !score) return null;

  const closed = Object.keys(state.bars).length;
  const mapSize = career.skills.length;
  const queue = stageOne(career, openSkills(career, state.bars)).queue;
  const activeGoal = state.goals.some((g) => g.type === "training" && g.status === "active");
  // persona line: "NEIL · 4th Year · Computer & IT" — the state's vocabulary
  // prints verbatim (yearLevel + the track's TRACK_LABELS label); no G-regex.
  const whoLine = [state.name, state.yearLevel, trackLabelOf(state.track)]
    .filter((part) => part && part !== "NEIL")
    .join(", ");

  const parts = [
    { pct: WEIGHTS.sp, earnedFrac: score.sp / WEIGHTS.sp },
    { pct: WEIGHTS.tp, earnedFrac: score.tp / WEIGHTS.tp },
    { pct: WEIGHTS.ar, earnedFrac: score.ar === null ? 0 : score.ar / WEIGHTS.ar },
    { pct: WEIGHTS.cc, earnedFrac: score.cc / WEIGHTS.cc },
  ];

  return (
    <section className="ob-screen">
      <div className="screen-head">
        <h1>Your starting line</h1>
        <p>Your baseline before training. It moves as you close skills on your pathway.</p>
      </div>
      <div className="panel readout">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
          <div>
            <span className="label">Readiness</span>
            <div className="ob-who">{whoLine}</div>
          </div>
          <div className="readout-score num">
            <span aria-label={`Readiness ${score.total} of 100`}>{score.total}</span>
            <small>/100</small>
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <SegRubricBar
            parts={parts}
            armed={armed}
            ariaLabel={`Readiness ${score.total} of 100 — skills ${score.sp} of ${WEIGHTS.sp}, training ${score.tp} of ${WEIGHTS.tp}, application readiness ${score.ar === null ? "not yet measured" : `${score.ar} of ${WEIGHTS.ar}`}, direction ${score.cc} of ${WEIGHTS.cc}`}
          />
        </div>
        <div className="ob-chan-rows" style={{ marginTop: 10 }}>
          <div className="tickline ob-chan-row">
            <span className="ob-channel-name">Skills</span>
            <span className="ob-channel-meta">
              {closed} of {mapSize} skills on your baseline
            </span>
            <span className="ob-channel-score num">
              {score.sp} <small>of {WEIGHTS.sp}</small>
            </span>
          </div>
          <div className="tickline ob-chan-row">
            <span className="ob-channel-name">Training</span>
            <span className="ob-channel-meta">
              {state.stageOneDone === 0 ? "First 3 steps ready, none finished yet" : `${state.stageOneDone} of 3 done`}
            </span>
            <span className="ob-channel-score num">
              {score.tp} <small>of {WEIGHTS.tp}</small>
            </span>
          </div>
          <div className="tickline ob-chan-row">
            <span className="ob-channel-name">Application readiness</span>
            <span className="ob-channel-meta">
              {score.ar === null ? "Not yet measured" : "unlimited re-runs — your latest run counts"}
            </span>
            <span className="ob-channel-score num">
              {score.ar === null ? "—" : `${score.ar} of ${WEIGHTS.ar}`}
            </span>
          </div>
          <div className="tickline ob-chan-row">
            <span className="ob-channel-name">Direction</span>
            <span className="ob-channel-meta">
              career picked, {activeGoal ? "plan started" : "set your first step next"}
            </span>
            <span className="ob-channel-score num">
              {score.cc} <small>of {WEIGHTS.cc}</small>
            </span>
          </div>
        </div>
      </div>

      <div className="ob-section-wide">
        <div className="panel nextcard">
          <h3>Your pathway to {career.name} is ready</h3>
          <p className="n-why">
            It starts where your gaps are biggest. Your first 3 steps are queued.
          </p>
          <div className="ob-pathsteps" style={{ marginTop: 10 }}>
            {queue.map((skill, i) => {
              const res = RESOURCES.find(
                (r) => r.careerId === career.id && r.skillsAddressed.includes(skill) && r.cost === "free"
              );
              return (
                <div key={skill} className="tickline ob-pathstep">
                  <span className="ob-rank num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="ob-path-skill">{skill}</span>
                  {res && (
                    <span className="ob-path-res num">
                      {res.title}, free, ~{res.durationHours} hrs
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="ob-ctas" style={{ gap: 20, flexWrap: "wrap" }}>
        <Link
          className="btn btn-primary btn-hero"
          href="/dashboard"
          onClick={() => clearDraft(studentId)}
        >
          Take me to my Dashboard
        </Link>
        <Link className="link-sub" href="/pathway">
          See the full pathway
        </Link>
      </div>
    </section>
  );
}

/* ---------- helpers kept below the component for readability ---------- */
