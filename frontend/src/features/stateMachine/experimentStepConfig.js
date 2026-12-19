export const experimentStepConfigs = {
  "ohms-law": {
    id: "ohms-law",
    title: "Ohm's Law Circuit Builder",
    steps: [
      {
        stepNumber: 1,
        title: "Build the circuit",
        instruction: "Place the battery and resistor in the workspace.",
        required: ["Battery", "Resistor"],
        validationRule: {
          requiredComponents: ["battery", "resistor"],
          forbiddenStates: ["SHORT_CIRCUIT"],
        },
        hint: "Use the Battery and Resistor buttons to add both components.",
      },
      {
        stepNumber: 2,
        title: "Close the switch",
        instruction: "Add a switch and an ammeter, then close the switch.",
        required: ["Switch", "Ammeter", "Closed switch"],
        validationRule: {
          requiredComponents: ["battery", "resistor", "switch", "ammeter"],
          forbiddenStates: ["SHORT_CIRCUIT"],
          requiredActions: ["switchClosed"],
        },
        hint: "Add the switch and ammeter, then use Closed switch.",
      },
      {
        stepNumber: 3,
        title: "Measure the circuit",
        instruction: "Set the series topology and verify a voltage near 9 V.",
        required: ["Series topology", "Voltmeter", "Voltage 9 V ± 0.5 V"],
        validationRule: {
          requiredComponents: ["battery", "resistor", "switch", "ammeter", "voltmeter"],
          expectedTopology: "series",
          targetMetrics: { voltage: { value: 9, tolerance: 0.5 } },
          forbiddenStates: ["SHORT_CIRCUIT"],
        },
        hint: "Choose Series, add the voltmeter, and set voltage close to 9 V.",
      },
    ],
  },
  "simple-pendulum": {
    id: "simple-pendulum",
    title: "Simple Pendulum",
    steps: [
      { stepNumber: 1, title: "Set the string length", instruction: "Choose a safe pendulum length.", required: ["Length"], validationRule: { targetMetrics: { length: { value: 1, tolerance: 0.1 } } }, hint: "Set the string length near 1 metre." },
      { stepNumber: 2, title: "Release the pendulum", instruction: "Release it from a small starting angle.", required: ["Small angle"], validationRule: { requiredActions: ["released"] }, hint: "Release the pendulum at a small angle." },
    ],
  },
  "hookes-law": {
    id: "hookes-law",
    title: "Hooke's Law",
    steps: [
      { stepNumber: 1, title: "Hang the spring", instruction: "Attach a spring and remove any unsafe load.", required: ["Spring"], validationRule: { requiredComponents: ["spring"], forbiddenStates: ["EXCESSIVE_EXTENSION"] }, hint: "Attach the spring before measuring." },
    ],
  },
};
