import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("../helpers/node-alias-loader.mjs", import.meta.url);

const { runLetterCheck } = await import("../../lib/engines/letter.ts");
const { getCareer } = await import("../../lib/fixtures/catalog.ts");

test("letter findings have unique ids when C# and C++ are both missing", () => {
  // arrange — swd carries both C# and C++ as core skills; the letter
  // mentions neither (no synonym entries exist for either name, so only
  // the literal phrases would match)
  const career = getCareer("swd")!;
  const text = [
    "Dear Hiring Manager,",
    "",
    "I am writing to apply for the associate developer position. During my studies I built small team projects, learned to break a problem into small tasks, and worked closely with classmates to deliver on time.",
    "",
    "I would welcome the chance to interview and discuss how my background could fit your team. Thank you for considering my application.",
    "",
    "Sincerely,",
    "Jane Doe",
  ].join("\n");

  // act
  const run = runLetterCheck({
    career,
    text,
    kind: "txt",
    fileName: "cover-letter.txt",
    at: "2026-12-15T00:00:00.000Z",
  });

  // assert
  const cSharp = run.findings.find((f) => f.title === "“C#” doesn't appear for this role");
  const cPlusPlus = run.findings.find((f) => f.title === "“C++” doesn't appear for this role");
  assert.ok(cSharp, "expected a finding for missing C#");
  assert.ok(cPlusPlus, "expected a finding for missing C++");
  assert.notEqual(cSharp.id, cPlusPlus.id);
  assert.equal(new Set(run.findings.map((f) => f.id)).size, run.findings.length);
});
