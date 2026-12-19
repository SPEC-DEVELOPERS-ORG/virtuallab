import test from "node:test";
import assert from "node:assert/strict";
import { validateStep } from "./validateStep.js";

const circuitStep = {
  validationRule: {
    requiredComponents: ["battery", "resistor"],
    expectedTopology: "series",
    targetMetrics: { voltage: { value: 9, tolerance: 0.5 } },
    forbiddenStates: ["SHORT_CIRCUIT"],
  },
};

test("rejects missing components", () => {
  const result = validateStep(circuitStep, {
    components: ["battery"],
    topology: "series",
    metrics: { voltage: 9 },
    actions: {},
    activeWarnings: [],
  });
  assert.equal(result.valid, false);
  assert.equal(result.code, "MISSING_COMPONENTS");
  assert.deepEqual(result.missingRequirements, ["resistor"]);
});

test("rejects incorrect topology", () => {
  const result = validateStep(circuitStep, {
    components: ["battery", "resistor"],
    topology: "parallel",
    metrics: { voltage: 9 },
    actions: {},
    activeWarnings: [],
  });
  assert.equal(result.valid, false);
  assert.equal(result.code, "INCORRECT_TOPOLOGY");
});

test("accepts measurements inside tolerance", () => {
  const result = validateStep(circuitStep, {
    components: ["battery", "resistor"],
    topology: "series",
    metrics: { voltage: 9.5 },
    actions: {},
    activeWarnings: [],
  });
  assert.equal(result.valid, true);
});

test("rejects measurements outside tolerance", () => {
  const result = validateStep(circuitStep, {
    components: ["battery", "resistor"],
    topology: "series",
    metrics: { voltage: 12 },
    actions: {},
    activeWarnings: [],
  });
  assert.equal(result.valid, false);
  assert.equal(result.code, "METRIC_OUT_OF_RANGE");
});

test("rejects forbidden safety states", () => {
  const result = validateStep(circuitStep, {
    components: ["battery", "resistor"],
    topology: "series",
    metrics: { voltage: 9 },
    actions: {},
    activeWarnings: ["SHORT_CIRCUIT"],
  });
  assert.equal(result.valid, false);
  assert.equal(result.code, "SHORT_CIRCUIT");
  assert.equal(result.warningSeverity, "danger");
});

test("requires configured user actions", () => {
  const step = {
    validationRule: {
      requiredComponents: ["battery", "resistor", "switch"],
      requiredActions: ["switchClosed"],
      forbiddenStates: [],
    },
  };
  const result = validateStep(step, {
    components: ["battery", "resistor", "switch"],
    topology: "series",
    metrics: {},
    actions: { switchClosed: false },
    activeWarnings: [],
  });
  assert.equal(result.valid, false);
  assert.equal(result.code, "REQUIRED_ACTION_MISSING");
});