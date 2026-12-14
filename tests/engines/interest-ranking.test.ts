import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// Production modules use the "@/…" alias, which plain node --test cannot
// resolve; register the test-only resolver before importing them.
register("../helpers/node-alias-loader.mjs", import.meta.url);

const { rankCareers } = await import("../../lib/engines/interest.ts");
const { degreeGateAllows } = await import("../../lib/degree-gate.ts");
const { CAREERS } = await import("../../lib/fixtures/catalog.ts");
const { canonProgramsOf } = await import("../../lib/fixtures/programs.ts");

test("rankCareers only returns degree-gated careers ordered by interest fit", () => {
  // arrange
  const programs = canonProgramsOf();
  const program =
    programs.find((p) => p === "BSCS") ??
    programs.find((p) => CAREERS.some((c) => !degreeGateAllows(p, c.degreeMap))) ??
    programs[0];
  const scores = { R: 6, I: 0, A: 0, S: 0, E: 0, C: 0 };
  const careersById = new Map(CAREERS.map((c) => [c.id, c]));

  // act
  const results = rankCareers(scores, CAREERS, (career) =>
    degreeGateAllows(program, career.degreeMap)
  );

  // assert
  assert.ok(results.length > 0);
  for (const result of results) {
    assert.equal(
      degreeGateAllows(program, careersById.get(result.careerId)!.degreeMap),
      true
    );
  }
  for (let i = 1; i < results.length; i += 1) {
    assert.ok(results[i - 1].fitScore >= results[i].fitScore);
  }
});
