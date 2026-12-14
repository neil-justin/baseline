"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TablePager from "@/components/TablePager";
import { ArrowRight, Check, CheckCheck, X } from "lucide-react";
import { SegRubricBar, VBadge } from "@/components/instrument";
import { rubricParts } from "@/lib/engines/rubric";
import { roundHalfDown, WEIGHTS, type Score } from "@/lib/engines/score";
import { shortSkill } from "./career-copy";
import InterestPanel from "./InterestPanel";
import type { CareerProps, RoleRowData, VerifiedBarData } from "./types";
import { degreeGateAllows } from "@/lib/degree-gate";

/**
 * v7.2 Careers surface interactivity — one role list, zero sub-tabs (ruled
 * page architecture 2026-10-28): the AI-ranked "Best matches for you" lens is
 * the DEFAULT reader of the single role card, with the track-filtered "All
 * roles" fallback; role rows expand into the ruled role-detail blocks
 * (catalog truth only), and the beat-6 SWITCH chain stays byte-honest:
 * confirm → POST /api/switch → honest dip → quick re-assessment →
 * POST /api/claim → recovered baseline.
 *
 * Dip basis: canon `_fixture-math.md` beat 6 reads SP 0 at the switch — a
 * ·✓ skill's transfer re-registers on the new career map at the re-assessment.
 * The readout therefore counts bars closed on the new map EXCLUDING the
 * carried set (computed from the real state transition, never painted).
 */

type Lens = "ranked" | (typeof TRACK_CHIPS)[number];
type Flow = "tabs" | "locked" | "confirm" | "recovered";

const TRACK_CHIPS = [
  "All",
  "Computer & IT",
  "Business & Management",
  "Accounting & Finance",
  "Office & Administration",
] as const;
const LENS_CHIPS = ["Best matches for you", ...TRACK_CHIPS] as const;

/* the ranked lens's user-facing label must map BACK to "ranked" — casting the
   label as Lens left the list matching no lens value: the chip sat unpressed
   on load and clicking it produced zero rows (the unreachable "no careers
   indexed" message) */
const lensForChip = (s: (typeof LENS_CHIPS)[number]): Lens =>
  s === "Best matches for you" ? "ranked" : (s as Lens);

const CANON_TARGET: { id: string; name: string } = {
  id: "qa",
  name: "Software QA Analyst",
};

/* degree-gate matching/ranking share lib/degree-gate.ts (the same rule the
   /api/switch route enforces server-side) — the ranked lens lists only the
   roles that map to the student's program */

/* the pager's page size — 10 rows a page is a REAL data need: the one-list
   shows the whole 36-career catalog on both lenses */
const PAGE_SIZE = 10;

interface DipView {
  score: Score;
  parts: ReturnType<typeof rubricParts>;
}

interface RecoveredData {
  score: Score;
}

/** degree-gate lockout — the target's majors don't include the student's program */
interface LockData {
  name: string;
  majors: string;
  program: string;
  fromName: string;
}

/** (the drawn-arrow component retired with the CTA canon port — the family's
    "Open your plan →"/"→" arrows render as text arrows, matching the band
    CTA and the progress/profile renders of the same string) */

function Chev() {
  /* drawn chevron — borders, no glyph font (family spec) */
  return <span className="chev" aria-hidden="true" />;
}

function BarLabel(score: Score, sub: string): string {
  return (
    `Score ${score.total} of 100 ${sub} — skill progress ${score.sp} of ${WEIGHTS.sp}, ` +
    `training progress ${score.tp} of ${WEIGHTS.tp}, application readiness ${score.ar === null ? "not yet measured" : score.ar + " of " + WEIGHTS.ar}, career direction ${score.cc} of ${WEIGHTS.cc}`
  );
}

export default function CareerClient({
  interest,
  card,
  verifiedBars,
  activeGoal,
  barsSources,
  roles,

  program,
}: CareerProps) {
  const router = useRouter();
  const [lens, setLens] = useState<Lens>("ranked");
  const [openId, setOpenId] = useState<string | null>(null);
  const [flow, setFlow] = useState<Flow>("tabs");
  const [lock, setLock] = useState<LockData | null>(null);
  const [discOpen, setDiscOpen] = useState(false);
  const [banner, setBanner] = useState(false);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const [flowTarget, setFlowTarget] = useState<{ id: string; name: string }>(CANON_TARGET);
  const [preSwitch, setPreSwitch] = useState<{
    fromName: string;
    verified: VerifiedBarData[];
    goal: string | null;
    bars: Record<string, string>;
  } | null>(null);
  const [recovered, setRecovered] = useState<RecoveredData | null>(null);
  const [qaGoalPosted, setQaGoalPosted] = useState(false);

  /* pager — rows keep their ABSOLUTE indices (page 2 opens at rank 11, never
     a re-numbered list). The auto-position guard covers the case where the
     current row sits past page 1: the pager opens ON that row's page so the
     row lands on the initially-open page. Dormant when it's on page 1. */
  const [page, setPage] = useState(() => {
    const initial = [...roles].sort((a, b) => b.x - a.x);
    const pageOf = (pred: (r: RoleRowData) => boolean) => {
      const i = initial.findIndex(pred);
      return i < 0 ? 0 : Math.floor(i / PAGE_SIZE) + 1;
    };
    return pageOf((r) => r.current) || 1;
  });

  /* lens/filter changes land on page 1 IN THE SAME EVENT: resetting the page
     from an effect fires after the browser paints, so the old page's slice
     flashes through the new lens (short or empty body) before regrowing —
     a cumulative layout shift on every tab click */
  const switchLens = (next: Lens) => {
    setLens(next);
    setPage(1);
  };


  /* arm the reset/recovered rubric bars ~250ms after the section shows */
  useEffect(() => {
    if (flow === "recovered") {
      const t = setTimeout(() => setArmed(true), 250);
      return () => clearTimeout(t);
    }
    setArmed(false);
  }, [flow]);

  /* the switch modal takes focus when it opens (Esc + Tab behave) */
  useEffect(() => {
    if (flow !== "confirm" && flow !== "locked") return;
    document.querySelector<HTMLElement>(".sw-dialog")?.focus();
  }, [flow]);

  const scrollTop = () => window.scrollTo(0, 0);

  // ---------- lens + the one list ----------
  /* Best matches (user ruling): ONLY the student's degree careers, ordered
     by the interest profiler's fit (server-computed rankCareers) —
     demonstrated-skill overlap breaks fit ties. No profile yet → the lens
     prompts for the check; it never ranks on confirmed checks. */
  const ranked = [...roles]
    .filter((r) => r.degreeAllowed)
    .sort((a, b) => (b.fit ?? -1) - (a.fit ?? -1) || b.x - a.x);
  const noInterest = !interest.scores;
  const rows: RoleRowData[] =
    lens === "ranked"
      ? ranked
      : lens === "All"
        ? roles
        : roles.filter((r) => r.trackLabel === lens);
  /* tabs only filter rows — the table always keeps the ranked layout
     (RANK / CAREER / ENTRY PATH — the fit column retired 2026-11-04:
     the ranked ORDER is the fit signal) */
  const colsClass = "cols-ranked";

  /* page slice — the lens-row kicker and the pager bar both print the
     page-true range computed from the same rows that render */
  const sliceStart = (page - 1) * PAGE_SIZE;
  const pageRows = rows.slice(sliceStart, sliceStart + PAGE_SIZE);
  const pageCount = Math.ceil(rows.length / PAGE_SIZE);
  const showingTo = Math.min(sliceStart + PAGE_SIZE, rows.length);

  // ---------- switch flow ----------
  const openConfirm = async (id: string) => {
    // every target resolves its own catalog row (the canon one too — the
    // degree gate and the carry filter read the full skill map + degreeMap);
    // catalog import is code-split
    try {
      const { getCareer } = await import("@/lib/fixtures/catalog");
      const t = getCareer(id);
      if (!t) return; // unknown id — honest failure, nothing changes
      setFlowTarget({ id: t.id, name: t.name });
      // degree gate (user ruling 2026-11-02): the program not being in the
      // target's major map locks the switch; an empty program feeds no gate
      if (!degreeGateAllows(program, t.degreeMap)) {
        setLock({
          name: t.name,
          majors: t.degreeMap.join(", "),
          // degreeGateAllows is false here ⇒ a program string exists
          program: program ?? "",
          fromName: card?.name ?? "your current role",
        });
        setDiscOpen(false);
        setFlow("locked");
        scrollTop();
        return;
      }
      setPreSwitch({
        fromName: card?.name ?? "",
        // carry-only truth (WHAT STAYS fix): list just the proven bars that
        // actually transfer — verified AND on the target's skill map
        verified: verifiedBars.filter((b) => t.skills.some((s) => s.name === b.name)),
        // goal-stays truth: a training goal carries only if its linked skill
        // sits on the target's map (milestones are career-agnostic and carry);
        // an irrelevant goal drops out of the modal entirely
        goal:
          activeGoal &&
          (!activeGoal.skill || t.skills.some((s) => s.name === activeGoal.skill))
            ? activeGoal.title
            : null,
        bars: barsSources,
      });
    } catch {
      return; // honest failure — nothing changes
    }
    setDiscOpen(false);
    setFlow("confirm");
    scrollTop();
  };

  const enterSwitch = () => {
    setDiscOpen(false);
    setBanner(true);
    switchLens("All");
    scrollTop();
  };

  const cancelSwitch = () => {
    if (busy) return;
    setBanner(false);
    setFlow("tabs");
    scrollTop();
  };

  async function doSwitch() {
    if (!preSwitch || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/switch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: flowTarget.id, student: "neil" }),
      });
      if (!res.ok) throw new Error("switch failed");
      router.refresh();
      const v = await (await fetch("/api/state", { cache: "no-store" })).json();
      const carried = new Set(
        Object.entries(preSwitch.bars)
          .filter(([, src]) => src === "verified")
          .map(([name]) => name)
      );
      const fresh = Object.keys(v.state.bars).filter(
        (n: string) => !carried.has(n)
      ).length;
      const sp = roundHalfDown((WEIGHTS.sp * fresh) / v.career.skills.length);
      const dipScore: Score = {
        sp,
        tp: v.score.tp,
        ar: v.score.ar ?? null,
        arParts: v.score.arParts,
        cc: v.score.cc,
        total: sp + v.score.tp + (v.score.ar ?? 0) + v.score.cc,
      };
      setRecovered({ score: dipScore });
      setFlow("recovered");
      scrollTop();
    } catch {
      setFlow("tabs");
    } finally {
      setBusy(false);
    }
  }

  const backToCareer = () => {
    setRecovered(null);
    setFlow("tabs");
    setBanner(false);
    switchLens("ranked");
    scrollTop();
  };

  async function postQaGoal() {
    setBusy(true);
    try {
      const res = await fetch("/api/goal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          student: "neil",
          title: "Build my first test plan",
          type: "training",
          resourceId: "res-qa-testing",
          skill: "Software Testing",
        }),
      });
      if (!res.ok) throw new Error("goal failed");
      setQaGoalPosted(true);
      router.refresh();
    } catch {
      /* honest failure: button stays enabled; the demo retries */
    } finally {
      setBusy(false);
    }
  }

  // ---------- markup ----------

  /** Careers band — the rethink (user ruling 2026-11-04, take 2): the
      track folds into the meta line and the ACCOUNT SKILL LEDGER owns
      the second row full-width — no framed cells (the two KPI bar cells
      died the same day; the Wave-3 C1 split-bar machinery with them). */
  const ledger = Object.entries(barsSources)
    .map(([name, src]) => ({ name, display: shortSkill(name), src }))
    .sort((a, b) => {
      const rank = (s: string) => (s === "verified" ? 0 : s === "checked" ? 1 : 2);
      return rank(a.src) - rank(b.src);
    });

  return (
    <div className="v7career">
      <InterestPanel scores={interest.scores} takenAt={interest.takenAt} />
      {/* ============================================================
          VIEW · Careers — default state (one list, zero sub-tabs)
          ============================================================ */}
      <section id="career-view">
        {/* named band — the tray carries the role identity (the standalone
            current-career card is dead: user ruling 2026-11-02 — its facts
            were half-duplicates of these band cells) + the ONE steer: the
            gaps CTA, with the switch disclosure riding under it */}
        <header className="band">
          <div className="bandrow">
            <div className="who">
              <h1 className="t">Your career</h1>
              {card ? (
                <p className="m">
                  <b>{card.name}</b>, {card.trackLabel}, {card.what}
                </p>
              ) : (
                <p className="m">No career picked yet.</p>
              )}
            </div>
            <div className="bandside">
              {/* the C3 band illustration (user ruling 2026-11-04): the career
                  fork — you are the ringed node, the chosen direction green,
                  the catalog open. Fixed-aspect block; hides ≤720 so it can
                  never reflow the band's text. (Sized down 200→160/112 in
                  the v9.1 whitespace round: at 140px tall the illustration
                  outweighed the three-line description and banked dead
                  space under it before the band's skills divider.) */}
              <svg className="band-fork" width="160" height="112" viewBox="0 0 200 140" aria-hidden="true">
                <path d="M48 122 L48 88" fill="none" stroke="var(--v-blue)" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M48 88 C 76 80, 92 60, 128 38" fill="none" stroke="var(--v-blue)" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M48 88 C 68 90, 102 100, 140 100" fill="none" stroke="#A8C7FA" strokeWidth="3" strokeLinecap="round" />
                <path d="M48 88 C 64 102, 78 116, 92 128" fill="none" stroke="var(--v-line, #dadce0)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 7" />
                <circle cx="48" cy="88" r="8" fill="var(--v-blue)" />
                <circle cx="48" cy="88" r="14" fill="none" stroke="var(--v-blue)" strokeWidth="1.8" opacity=".3" />
                <circle cx="128" cy="38" r="7" fill="var(--v-green)" />
                <circle cx="140" cy="100" r="6" fill="#fff" stroke="#dadce0" strokeWidth="2.2" />
                <circle cx="92" cy="128" r="5.5" fill="#fff" stroke="#dadce0" strokeWidth="2.2" />
                <circle cx="164" cy="26" r="10" fill="var(--v-blue-wash)" />
              </svg>
              <div className="bandside-col">
              {card ? (
                <>
                  <a className="cta" href="/pathway">
                    Open your plan{" "}
                    <ArrowRight size={14} aria-hidden="true" />
                  </a>
                  <div className="cc-switch">
                    <button
                      className="quiet-toggle"
                      type="button"
                      aria-expanded={discOpen}
                      aria-controls="switch-disclosure"
                      onClick={() => setDiscOpen((o) => !o)}
                    >
                      Switch career
                    </button>
                    <div className={`disclosure ${discOpen ? "show" : ""}`} id="switch-disclosure">
                      <p>
                        Score and gap bars reset toward the new career — proven skills (
                        {verifiedBars.map((b, i) => (
                          <span key={b.name}>
                            {i > 0 && " "}
                            <VBadge ok>
                              {b.name}{" "}
                              {b.src === "verified" ? <Check size={11} aria-hidden="true" /> : <CheckCheck size={11} aria-hidden="true" />}
                            </VBadge>
                          </span>
                        ))}
                        ) and goals stay.{" "}
                        <button className="quiet-toggle disc-go" type="button" onClick={enterSwitch}>
                          Browse careers to switch{" "}
                          <ArrowRight size={14} aria-hidden="true" />
                        </button>
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={() => {
                    switchLens("All");
                    scrollTop();
                  }}
                >
                  Explore by track
                </button>
              )}
              </div>
            </div>
          </div>
          {card && (
            <div className="band-ledger">
              <span className="label">Your skills</span>
              {ledger.length > 0 ? (
                <p className="skill-chips ledger-chips">
                  {ledger.map((s) => (
                    <span
                      className={`chip ${
                        s.src === "verified" ? "c-green" : s.src === "checked" ? "c-blue" : "c-grey hatch-chip"
                      }`}
                      key={s.name}
                    >
                      {s.display}
                    </span>
                  ))}
                </p>
              ) : (
                <p className="ledger-empty num">
                  No skills on file yet — a passed check starts your ledger.
                </p>
              )}
            </div>
          )}
        </header>

        {/* lens rail — OUTSIDE the card (user ruling 2026-11-02): the chips
            are a toolbar over the list, the SHOWING kicker rides with them */}
        <div className="lens-row">
          <div className="ptabs" role="group" aria-label="Filter by track" id="strand-chips">
            {LENS_CHIPS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={lens === lensForChip(s)}
                onClick={() => {
                  switchLens(lensForChip(s));
                  setOpenId(null);
                }}
              >
                {s}
              </button>
            ))}
          </div>
          {/* the ONE tracked SHOWING line — page-true range on the paged list
              (rows keep absolute positions); the zero-branches keep bytes */}
          {!(noInterest && lens === "ranked") && (
            <span className="kicker num" id="explore-count">
              {rows.length === 0 ? (
                <>SHOWING {rows.length} OF {rows.length} CAREERS</>
              ) : (
                <>
                  SHOWING {sliceStart + 1}–{showingTo} OF {rows.length} CAREERS
                </>
              )}
            </span>
          )}
        </div>

        {/* ---------- the one role list (Best matches / All roles) ---------- */}
        <div className="card rolecard">
          {banner && (
            <div className="sw-banner">
              Browsing to switch — nothing changes until you confirm a different career.
            </div>
          )}

          {noInterest && lens === "ranked" ? (
            /* no profiler yet: Best matches cannot rank — prompt for the check */
            <div className="match-table">
              <div className="match-row">
                <div className="m-main">
                  <span className="m-name">No interest profile yet</span>
                </div>
                <p className="m-sub num">
                  Best matches ranks the careers under your degree by your interest
                  profile.{" "}
                  <a href="/interest">Take the interest check</a> — then this list
                  orders itself.
                </p>
              </div>
            </div>
          ) : (
            <>
            <div className={`index-table ${colsClass}`}>
              <div className="index-colheads" aria-hidden="true">
                <span className="ch-rank">RANK</span>
                <span className="ch-career">CAREER</span>
                <span className="ch-entry">ENTRY PATH</span>
                <span className="ch-exp" aria-hidden="true" />
              </div>

              {/* the page slice — `i` is the ABSOLUTE sheet index (rank prints
                  sliceStart + i + 1, so page 2 opens at rank 11); the pagers
                  above keep both lenses' indices engine-true */}
              {pageRows.map((r, i) => {
                const abs = sliceStart + i;
                return (
                  <div className="role-block" key={r.id}>
                    <div
                      className={`index-row ${colsClass}${openId === r.id ? " row-open" : ""}`}
                      onClick={() => setOpenId((cur) => (cur === r.id ? null : r.id))}
                    >
                      <span className="rank num">{abs + 1}</span>
                      <span className="cell-career">
                        <button
                          type="button"
                          className="row-name"
                          aria-expanded={openId === r.id}
                          aria-controls={`detail-${r.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenId((cur) => (cur === r.id ? null : r.id));
                          }}
                        >
                          {r.name}
                        </button>
                        {r.current && <span className="chip c-blue">CURRENT</span>}
                        <span className="c-sub">
                          {r.current ? r.why : r.what}
                        </span>
                      </span>
                      <span className="cell-entry num">{r.entry}</span>
                      <span className="cell-exp" aria-hidden="true">
                        <Chev />
                      </span>
                    </div>

                    {/* role detail — the registry-fact strip (v7.3 ruling) plus
                        the skills block (user ruling 2026-11-04, take 2): the
                        role's FULL map renders every time — a chip's STATE
                        highlights the overlap with the student's account bars
                        (green = verified, blue = checked, hatch = claimed,
                        quiet outline = not on file); no "skills in common"
                        dead end, the fit column's count stays the headline
                        truth */}
                    {openId === r.id && (
                      <div className="index-detail" id={`detail-${r.id}`}>
                        <div className="d-grid">
                          <div className="d-block">
                            <span className="label">REGISTERED OCCUPATION</span>
                            <p className="num">{r.psoc}</p>
                          </div>
                          <div className="d-block">
                            <span className="label">MAJORS THAT MAP HERE</span>
                            <p>{r.majors}</p>
                          </div>
                          <div className="d-block">
                            <span className="label">JOB MARKET</span>
                            <p>{r.demand}</p>
                          </div>
                          <div className="d-block d-wide">
                            <span className="label">SKILLS ON THIS MAP</span>
                            <p className="skill-chips">
                              {r.mapSkills.map((s) => {
                                const src = barsSources[s.name];
                                const cls =
                                  src === "verified"
                                    ? "c-green"
                                    : src === "checked"
                                      ? "c-blue"
                                      : src === "claimed"
                                        ? "c-grey hatch-chip"
                                        : "c-outline";
                                return (
                                  <span className={`chip ${cls}`} key={s.name}>
                                    {s.display}
                                  </span>
                                );
                              })}
                            </p>
                            <p className="skill-map-note num">{r.skillsSummary}</p>
                          </div>
                        </div>
                        {!r.current && (
                          <div className="d-cta">
                            <button
                              className="btn btn-ghost"
                              type="button"
                              onClick={() => openConfirm(r.id)}
                            >
                              Change target role
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* the pager closes the paged list — nav-only, because the
                lens-row kicker carries the one tracked SHOWING line (the
                Sparing Label Rule); a single-page list stays pager-free
                (element budget) */}
            {pageCount > 1 ? (
              <TablePager
                showRange={false}
                showingFrom={sliceStart + 1}
                showingTo={showingTo}
                total={rows.length}
                page={page}
                pageCount={pageCount}
                onPage={setPage}
              />
            ) : null}
            </>
          )}

        </div>
      </section>

      {/* ============================================================
          SWITCH FLOW — a MODAL over the careers page (user ruling
          2026-11-02: "Change target role must not steer the user to a
          different page with no way back"). confirm → dip → recovered
          run inside one dialog; "Keep {preSwitch.fromName}" / Esc /
          scrim close it back (confirm state only — after the commit
          the modal follows the flow's state, never exits early).
          The beat-6 walk (Software Developer → Software QA Analyst)
          is unchanged otherwise.
          ============================================================ */}
      {flow !== "tabs" && (
        <div className="sw-modal" role="dialog" aria-modal="true" aria-label="Switch career">
          <div
            className="sw-scrim"
            onClick={flow === "confirm" || flow === "locked" ? cancelSwitch : undefined}
          />
          <div
            className="sw-dialog"
            data-flow={flow}
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key === "Escape" && (flow === "confirm" || flow === "locked")) cancelSwitch();
            }}
          >
            <button
              className="sw-close"
              type="button"
              aria-label={flow === "recovered" ? "Close" : "Cancel switch"}
              disabled={busy}
              onClick={flow === "recovered" ? backToCareer : cancelSwitch}
            >
              <X size={18} aria-hidden="true" />
            </button>
            {/* state 0 · degree gate: the target isn't mapped from the
                student's program — no switch offered */}
            <section id="sw-locked" hidden={flow !== "locked"}>
              {flow === "locked" && lock && (
                <>
                  <header className="sw-head">
                    <h1 className="t">Can&apos;t switch to {lock.name}</h1>
                  </header>
                  <div className="sw-panel">
                    <p className="sw-cost">
                      Degree gate — <b>{lock.program}</b> isn&apos;t in the majors that map to this
                      role, so the switch isn&apos;t offered.
                    </p>
                    <div className="sw-stays">
                      <span className="label">MAJORS THAT MAP HERE</span>
                      <p>{lock.majors}</p>
                    </div>
                    <div className="sw-actions">
                      <button className="btn btn-primary" type="button" onClick={cancelSwitch}>
                        Keep {lock.fromName}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>

            {/* state 1 · confirm, cost first */}
            <section id="sw-confirm" hidden={flow !== "confirm"}>
        {flow === "confirm" && preSwitch && (
          <>
            <header className="sw-head">
              <h1 className="t">Switch to {flowTarget.name}?</h1>
            </header>
            <div className="sw-panel">
              <p className="sw-cost">Gap bars and training progress reset for the new role.</p>
              {(preSwitch.verified.length > 0 || preSwitch.goal) && (
                <div className="sw-stays">
                  <span className="label">WHAT STAYS</span>
                  {preSwitch.verified.length > 0 && (
                    <p>
                      Skills already proven:{" "}
                      {preSwitch.verified.map((b, i) => (
                        <span key={b.name}>
                          {i > 0 && " "}
                          <VBadge ok>
                            {b.name}{" "}
                            {b.src === "verified" ? <Check size={11} aria-hidden="true" /> : <CheckCheck size={11} aria-hidden="true" />}
                          </VBadge>
                        </span>
                      ))}
                    </p>
                  )}
                  {preSwitch.goal && (
                    <span className="sw-goal">
                      Your goal &ldquo;{preSwitch.goal}&rdquo; stays active.
                    </span>
                  )}
                </div>
              )}
              <p className="sw-backnote">Switching saves immediately — you can switch back any time.</p>
              <div className="sw-actions">
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={busy}
                  onClick={doSwitch}
                >
                  {busy ? "Switching…" : `Switch to ${flowTarget.name}`}
                </button>
                <button className="btn btn-ghost" type="button" disabled={busy} onClick={cancelSwitch}>
                  Keep {preSwitch.fromName}
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* state 2 · recovered — score reset, simplified */}
      <section id="sw-recovered" hidden={flow !== "recovered"}>
        {flow === "recovered" && recovered && (
          <>
            <header className="sw-head">
              <h1 className="t">Your baseline on {flowTarget.name}</h1>
            </header>

            <div className="card readout">
              <div className="readout-head">
                <div>
                  <span className="label">
                    READINESS — <b className="sample-tag">{flowTarget.name.toUpperCase()}</b>
                  </span>
                  <div className="readout-sub">out of 100, right after the switch</div>
                </div>
                <div className="readout-score num">
                  {recovered.score.total}
                  <small>/100</small>
                </div>
              </div>
              <div className="rubric-mini">
                <SegRubricBar
                  parts={rubricParts(recovered.score)}
                  armed={armed}
                  height={10}
                  ariaLabel={BarLabel(recovered.score, "after the switch")}
                />
              </div>
              <div className="readout-legend">
                <span><b>Skill progress</b> {recovered.score.sp}/{WEIGHTS.sp}</span>
                <span><b>Training</b> {recovered.score.tp}/{WEIGHTS.tp}</span>
                <span><b>Application readiness</b> {recovered.score.ar === null ? "—" : `${recovered.score.ar}/${WEIGHTS.ar}`}</span>
                <span><b>Career direction</b> {recovered.score.cc}/{WEIGHTS.cc}</span>
              </div>
            </div>

            {/* existing Q13: a new Training goal is suggested in the new career's terms —
                  the canon suggestion is wired to the QA walk (beat 7) */}
              {flowTarget.id === CANON_TARGET.id && (
                <div className="card nextcard">
                  <h3>Set your next goal</h3>
                  <p className="n-target num">
                    free, ~4 hours, Test Automation University
                  </p>
                  <p className="n-why">
                    Closes your first open gap in Software Testing — one of the skills QA analysts use every day.
                  </p>
                  <p className="n-why n-why-quiet">
                    When you finish the resource and pass its 5-question check, this goal marks itself done —
                    automatically, under Progress. You&apos;ll see it happen.
                  </p>
                  <div className="n-cta">
                    <button
                      className="btn btn-primary"
                      type="button"
                      disabled={qaGoalPosted || busy}
                      onClick={postQaGoal}
                    >
                      {qaGoalPosted ? "Goal set — it's on your Progress page." : "Set this goal"}
                    </button>
                  </div>
                </div>
              )}
              <div className="sw-actions rec-actions">
                {/* the view's one primary is the suggested goal; the plan stays a
                    ghost — ghost-label port (ledger tail, 2026-11-03): the CTA
                    canon "Open your plan →" replaces the retired "See your
                    gaps" naming */}
                <a className="btn btn-ghost" href="/pathway">
                  Open your plan{" "}
                  <span className="arrow">
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </a>
                <button className="btn btn-ghost" type="button" onClick={() => backToCareer()}>
                  Back to Career
                </button>
              </div>
          </>
        )}
      </section>
          </div>
        </div>
      )}
    </div>
  );
}
