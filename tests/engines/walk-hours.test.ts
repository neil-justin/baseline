import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("../helpers/node-alias-loader.mjs", import.meta.url);

const { buildWalk } = await import("../../lib/engines/walk.ts");
const { getCareer } = await import("../../lib/fixtures/catalog.ts");

test("walk never prints undefined hours", () => {
  // arrange
  const career = getCareer("swd")!;
  const walk = buildWalk(career, {}, []);

  // act
  const withMaterial = walk.nodes.filter((n) => n.material);

  // assert
  assert.ok(withMaterial.length > 0);
  for (const node of withMaterial) {
    assert.doesNotMatch(node.material!.hrs, /undefined/);
    assert.match(node.material!.hrs, /^(~\d+ hrs|hours not listed)$/);
  }
});

test("walk says hours not listed when the picked resource lists none", () => {
  // arrange — the AWS overlay course carries no durationHours
  const career = getCareer("swd")!;
  const walk = buildWalk(career, {}, []);

  // act
  const aws = walk.nodes.find((n) => n.skill === "Amazon Web Services AWS software");

  // assert
  assert.ok(aws?.material);
  assert.equal(aws.material.hrs, "hours not listed");
});
