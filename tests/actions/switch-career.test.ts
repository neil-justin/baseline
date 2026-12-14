import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import type { StudentState } from "../../lib/types.ts";

register("../helpers/node-alias-loader.mjs", import.meta.url);

const { switchCareer } = await import("../../lib/actions.ts");
const { getCareer } = await import("../../lib/fixtures/catalog.ts");

function state(careerId: string, bars: StudentState["bars"]): StudentState {
  return {
    id: "test-student",
    name: "Test Student",
    yearLevel: "4th Year",
    track: "it",
    careerId,
    bars,
    provenArchive: {},
    goals: [],
    stageOneDone: 2,
    stageOneQueue: [],
    softSkills: {},
    decisions: { verifiedTransferred: [] },
    events: [],
  };
}

test("switching career carries verified and checked skills on the new map", () => {
  // arrange — Python sits on both swd and qa overlay maps
  const from = getCareer("swd")!;
  const to = getCareer("qa")!;
  const shared = from.skills.find((s) => to.skills.some((t) => t.name === s.name))!.name;
  const before = state("swd", {
    [shared]: { source: "verified" },
    [from.skills.find((s) => s.name !== shared)!.name]: { source: "checked" },
  });

  // act
  const result = switchCareer(before, "qa");

  // assert
  assert.ok(!result.error);
  assert.equal(result.state.careerId, "qa");
  assert.equal(result.state.bars[shared].source, "verified");
  assert.ok(result.state.decisions.verifiedTransferred.includes(shared));
});

test("switching career restores archived checked skills and drops unproven bars", () => {
  // arrange
  const from = getCareer("swd")!;
  const to = getCareer("qa")!;
  const shared = from.skills.find((s) => to.skills.some((t) => t.name === s.name))!.name;
  const before = state("swd", {});
  before.provenArchive = { [shared]: { source: "checked" }, "GitHub": { source: "checked" } };

  // act
  const result = switchCareer(before, "qa");

  // assert
  assert.ok(!result.error);
  assert.equal(result.state.bars[shared].source, "checked");
  assert.ok(!("GitHub" in result.state.bars) || to.skills.some((s) => s.name === "GitHub"));
  assert.equal(result.state.stageOneDone, 0);
});
