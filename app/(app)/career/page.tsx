import type { Metadata } from "next";
import { getStudentView } from "@/lib/db";
import { requireStudent } from "@/lib/session";
import { CAREERS } from "@/lib/fixtures/catalog";
import { skillsMatch } from "@/lib/engines/gaps";
import { rankCareers } from "@/lib/engines/interest";
import { scoreView } from "@/lib/engines/rubric";
import { degreeGateAllows } from "@/lib/degree-gate";
import { TRACK_LABELS, trackLabelOf } from "@/lib/fixtures/catalog";
import type { BarSource } from "@/lib/types";
import CareerClient from "./CareerClient";
import {
  careerWhat,
  careerWhyLine,
  entryDisplay,
  shortSkill,
} from "./career-copy";
import type { CareerProps, RoleRowData } from "./types";
import "./career.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Careers — Baseline",
};

/**
 * v7.2 Careers surface — server-computed one-list (ruled page architecture,
 * 2026-10-28, zero sub-tabs): the AI-ranked "Best matches for you" lens is
 * the DEFAULT view of the single role catalog, with the track-filtered
 * "All roles" fallback. Every fit number derives from the computed state
 * (`lib/engines/gaps.ts` skillsMatch over demonstrated bars only); the
 * role-detail blocks are catalog truth (PSOC / majors / JobsFit receipt /
 * provenance). Nothing here is painted.
 */

/** the current card keeps its hand-authored baseline copy */
function demandLine(c: (typeof CAREERS)[number]): string {
  if (c.demandBlock.status === "institutional-judgment") {
    // ruling R4: extension roles must NEVER read as demand-named
    return "Not on the JobsFit demand lists — admitted by institutional judgment.";
  }
  return c.demandBlock.source;
}

function skillsSummary(c: (typeof CAREERS)[number]): string {
  const core = c.skills.filter((s) => s.tier === "core").length;
  const tags = [...new Set(c.skills.map((s) => s.sourceTag))].map(
    (t) => SOURCE_TAG_NAMES[t] ?? t
  );
  return `${c.skills.length} skills on the map — ${core} core, ${c.skills.length - core} supporting, ${tags.join(", ")}`;
}

/** human-first names for the provenance tags (codes stay receipts-only) */
const SOURCE_TAG_NAMES: Record<string, string> = {
  PSF: "Philippine Skills Framework",
  PSOC: "PSOC 2012 occupation list",
  NACE: "NACE competencies",
  "O*NET": "O*NET",
  TESDA: "TESDA",
};

export default async function CareerPage() {
  const profile = await requireStudent();
  const { state, career } = await getStudentView(profile.studentId);

  // --- current-career card (null → undecided default) ---
  const card = career
    ? (() => {
        const v = scoreView(career, state);
        return {
          id: career.id,
          name: career.name,
          what: careerWhat(career),
          why: careerWhyLine(career),
          trackLabel: trackLabelOf(career.track),
          entry: entryDisplay(career),
          closed: v.closed,
          mapSize: v.mapSize,
          verified: Object.values(state.bars).filter(
            (b) => b.source === "verified" || b.source === "checked"
          ).length,
          claimed: Object.values(state.bars).filter((b) => b.source === "claimed").length,
          stageOneDone: v.stageOne.done,
        };
      })()
    : null;

  // --- proven skills on the profile (any career) — badges + what-stays copy ---
  const shortSrc = (src: BarSource): string => src;
  const verifiedBars = Object.entries(state.bars)
    .filter(([, b]) => b.source === "verified" || b.source === "checked")
    .map(([name, b]) => ({ name: shortSkill(name), src: shortSrc(b.source) }));

  const activeGoal = state.goals.find(
    (g) => g.type === "training" && g.status === "active"
  );

  // --- the one role list: the WHOLE catalog scored against demonstrated
  //     skills, catalog order breaking ties (stable sort) — the ranked lens
  //     reads this ordering straight off the engine, never painted ---
  const demonstrated = Object.values(state.bars).filter(
    (b) => b.source === "verified" || b.source === "checked"
  );
  const zeroConfirmed = demonstrated.length === 0;

  /* Best matches basis (user ruling): the student's degree gates the list
     FIRST (degreeGateAllows below), the interest profiler orders it —
     skillsMatch overlap is only the tie-break. No profile → fit null and
     the lens prompts for the check instead of ranking on checks. */
  const fitById = new Map(
    state.interest
      ? rankCareers(state.interest.scores, CAREERS, (c) =>
          degreeGateAllows(profile.program, c.degreeMap)
        ).map((f) => [f.careerId, f.fitScore])
      : []
  );

  const roles: RoleRowData[] = CAREERS.map((c) => {
    const m = skillsMatch(c, state.bars);
    return {
      id: c.id,
      name: c.name,
      trackLabel: TRACK_LABELS[c.track],
      x: m.x,
      y: m.y,
      what: careerWhat(c),
      why: careerWhyLine(c),
      entry: entryDisplay(c),
      current: c.id === career?.id,
      psoc: `${c.psocTitle} — PSOC ${c.psocCode}`,
      majors: c.degreeMap.join(", "),
      demand: demandLine(c),
      skillsSummary: skillsSummary(c),
      mapSkills: c.skills.map((s) => ({ name: s.name, display: shortSkill(s.name) })),
      /** degree-gate truth (user ruling 2026-11-02): the ranked "Best matches"
       *  lens lists only roles that map to the student's program */
      degreeAllowed: degreeGateAllows(profile.program, c.degreeMap),
      fit: fitById.get(c.id) ?? null,
    };
  });

  const props: CareerProps = {
    interest: {
      scores: state.interest?.scores ?? null,
      takenAt: state.interest
        ? new Date(state.interest.takenAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })
        : null,
    },
    card,
    verifiedBars,
    activeGoal: activeGoal
      ? { title: activeGoal.title, skill: activeGoal.skill ?? null }
      : null,
    barsSources: Object.fromEntries(
      Object.entries(state.bars).map(([name, b]) => [name, b.source])
    ),
    roles,
    zeroConfirmed,
    program: profile.program,
  };

  return <CareerClient {...props} />;
}
