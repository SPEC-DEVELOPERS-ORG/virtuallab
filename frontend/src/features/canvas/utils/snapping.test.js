import assert from "node:assert/strict";
import test from "node:test";
import { getSafeGridSize, snapPosition } from "./snapping.js";

test("uses a configured grid size for snapping", () => {
  const gridSize = getSafeGridSize(40);

  assert.equal(gridSize, 40);
  assert.deepEqual(snapPosition({ x: 61, y: 99 }, gridSize), {
    x: 80,
    y: 80,
  });
});

test("falls back to the default grid size for invalid configuration", () => {
  for (const gridSize of [undefined, 0, -10, Number.NaN]) {
    assert.equal(getSafeGridSize(gridSize), 20);
  }
});
