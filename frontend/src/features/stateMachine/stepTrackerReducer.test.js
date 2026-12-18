import test from "node:test";
import assert from "node:assert/strict";
import {
  initialStepState,
  stepTrackerReducer,
} from "./stepTrackerReducer.js";

test("completing the active step unlocks the next step", () => {
  const state = stepTrackerReducer(initialStepState, {
    type: "VALIDATION_SUCCESS",
    stepNumber: 1,
  });
  assert.deepEqual(state.completedSteps, [1]);
  assert.equal(state.currentStep, 2);
});

test("out-of-order validation cannot unlock a step", () => {
  const state = stepTrackerReducer(initialStepState, {
    type: "VALIDATION_SUCCESS",
    stepNumber: 2,
  });
  assert.deepEqual(state.completedSteps, []);
  assert.equal(state.currentStep, 1);
});

test("success preserves hints, mistakes, and elapsed time", () => {
  const state = {
    ...initialStepState,
    hintsUsed: 2,
    mistakes: [{ code: "MISSING_COMPONENTS" }],
    elapsedSeconds: 42,
  };
  const next = stepTrackerReducer(state, {
    type: "VALIDATION_SUCCESS",
    stepNumber: 1,
  });
  assert.equal(next.hintsUsed, 2);
  assert.equal(next.elapsedSeconds, 42);
  assert.equal(next.mistakes.length, 1);
});

test("reset restores initial progress", () => {
  const state = {
    currentStep: 3,
    completedSteps: [1, 2],
    mistakes: [{ code: "SHORT_CIRCUIT" }],
    hintsUsed: 4,
    elapsedSeconds: 90,
  };
  assert.deepEqual(
    stepTrackerReducer(state, { type: "RESET_PROGRESS" }),
    initialStepState,
  );
});
