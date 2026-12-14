import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import type { StudentState } from "../../lib/types.ts";

// Production modules use the "@/…" alias, which plain node --test cannot
// resolve; register the test-only resolver before importing them.
register("../helpers/node-alias-loader.mjs", import.meta.url);

const { markCourseDone, markCourseUndone } = await import("../../lib/actions.ts");
const { getCareer } = await import("../../lib/fixtures/catalog.ts");
const { computeScore } = await import("../../lib/engines/score.ts");

const career = getCareer("swd")!;

function swdState(bars: StudentState["bars"]): StudentState {
  return {
    id: "test-student",
    name: "Test Student",
    yearLevel: "4th Year",
    track: "it",
    careerId: "swd",
    bars,
    provenArchive: {},
    goals: [],
    stageOneDone: 0,
    stageOneQueue: [],
    softSkills: {},
    decisions: { verifiedTransferred: [] },
    events: [],
  };
}

function scoreOf(state: StudentState) {
  return computeScore({
    bars: state.bars,
    careerId: state.careerId,
    careerSkillCount: career.skills.length,
    goals: state.goals,
    stageOneDone: state.stageOneDone,
  });
}

test("marking a course done closes the skill and raises SP", () => {
  // arrange
  const skill = career.skills[0].name;
  const state = swdState({});
  const spBefore = scoreOf(state).sp;

  // act
  const result = markCourseDone(state, skill);

  // assert
  assert.ok(scoreOf(result.state).sp > spBefore);
  assert.equal(result.state.bars[skill].source, "checked");
});

test("marking a course done does not downgrade a verified skill", () => {
  // arrange
  const skill = career.skills[0].name;
  const state = swdState({ [skill]: { source: "verified" } });

  // act
  const result = markCourseDone(state, skill);

  // assert
  assert.equal(result.state.bars[skill].source, "verified");
});

test("marking a course done rejects a skill not on the career map", () => {
  // arrange
  const skill = `${career.skills[0].name} (not on this map)`;
  const state = swdState({ [career.skills[1].name]: { source: "checked" } });
  const barsBefore = structuredClone(state.bars);

  // act
  const result = markCourseDone(state, skill);

  // assert
  assert.ok(result.error);
  assert.deepEqual(result.state.bars, barsBefore);
});

test("unmarking a course reopens the skill and lowers SP", () => {
  // arrange
  const skill = career.skills[0].name;
  const state = markCourseDone(swdState({}), skill).state;
  const spBefore = scoreOf(state).sp;

  // act
  const result = markCourseUndone(state, skill);

  // assert
  assert.ok(!(skill in result.state.bars));
  assert.ok(scoreOf(result.state).sp < spBefore);
});

test("unmarking does not reopen a verified skill", () => {
  // arrange
  const skill = career.skills[0].name;
  const state = swdState({ [skill]: { source: "verified" } });
  const barsBefore = structuredClone(state.bars);

  // act
  const result = markCourseUndone(state, skill);

  // assert
  assert.equal(result.state.bars[skill].source, "verified");
  assert.deepEqual(result.state.bars, barsBefore);
});

test("unmarking a skill not on the career map errors and changes nothing", () => {
  // arrange
  const skill = `${career.skills[0].name} (not on this map)`;
  const state = swdState({ [career.skills[0].name]: { source: "checked" } });
  const barsBefore = structuredClone(state.bars);

  // act
  const result = markCourseUndone(state, skill);

  // assert
  assert.ok(result.error);
  assert.deepEqual(result.state.bars, barsBefore);
});
