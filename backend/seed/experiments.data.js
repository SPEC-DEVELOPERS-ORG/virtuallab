/**
 * Seed definitions for the 3 Version 1 MVP Physics experiments.
 * Step validation rule keys match the frontend WorkspaceState contract.
 */
const experimentsData = [
  {
    slug: 'ohms-law',
    title: "Ohm's Law Circuit Builder",
    description:
      'Build a simple DC series circuit with a battery, resistor, switch, and virtual multimeters to verify V = I × R safely.',
    category: 'electricity',
    difficulty: 'beginner',
    objectives: [
      'Construct a closed series circuit without creating a short circuit.',
      'Measure electric current (I) in amperes using a series ammeter.',
      'Measure voltage drop (V) across a resistor using a parallel voltmeter and verify V = IR.',
    ],
    canvasConfig: {
      width: 800,
      height: 500,
      gridSize: 20,
      availableComponents: [
        'battery_9v',
        'resistor_10',
        'resistor_20',
        'switch',
        'ammeter',
        'voltmeter',
        'wire',
      ],
      initialParameters: {
        voltage: 9,
        resistance: 10,
      },
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Connect Power Source & Resistor',
        instruction:
          'Drag the 9V battery and 10Ω resistor onto the board and connect them in series.',
        hint: 'Drag the red terminal of the 9V battery to the left terminal of the 10Ω resistor, then close the loop.',
        validationRule: {
          type: 'CIRCUIT_MATCH',
          requiredComponents: ['battery_9v', 'resistor_10'],
          expectedTopology: 'SERIES_CLOSED',
          targetMetrics: {
            voltage: { value: 9, tolerance: 0.1 },
            current: { value: 0.9, tolerance: 0.05 },
          },
          forbiddenStates: ['SHORT_CIRCUIT'],
        },
      },
      {
        stepNumber: 2,
        title: 'Insert Ammeter & Switch',
        instruction:
          'Add a switch and an ammeter in series with the 10Ω resistor, then close the switch to read the current.',
        hint: 'An ammeter must be connected in series so all current flows through it.',
        validationRule: {
          type: 'CIRCUIT_MATCH',
          requiredComponents: ['battery_9v', 'resistor_10', 'switch', 'ammeter'],
          expectedTopology: 'SERIES_CLOSED',
          targetMetrics: {
            current: { value: 0.9, tolerance: 0.05 },
          },
          forbiddenStates: ['SHORT_CIRCUIT'],
        },
      },
      {
        stepNumber: 3,
        title: 'Measure Voltage Across Resistor',
        instruction:
          'Connect the voltmeter in parallel across the 10Ω resistor and verify V = 9.0 V and I = 0.9 A.',
        hint: 'Place the voltmeter leads on both sides of the 10Ω resistor (parallel connection).',
        validationRule: {
          type: 'CIRCUIT_MATCH',
          requiredComponents: [
            'battery_9v',
            'resistor_10',
            'switch',
            'ammeter',
            'voltmeter',
          ],
          expectedTopology: 'SERIES_WITH_PARALLEL_VOLTMETER',
          targetMetrics: {
            voltage: { value: 9, tolerance: 0.1 },
            resistance: { value: 10, tolerance: 0.1 },
            current: { value: 0.9, tolerance: 0.05 },
          },
          forbiddenStates: ['SHORT_CIRCUIT'],
        },
      },
    ],
    quizQuestions: [
      {
        question:
          'If a 9V battery is connected across a 10Ω resistor, what is the resulting current?',
        options: ['0.09 A', '0.9 A', '9.0 A', '90 A'],
        correctIndex: 1,
        explanation: 'By Ohm’s Law, I = V / R = 9 V / 10 Ω = 0.9 A.',
      },
      {
        question: 'How must an ammeter be connected in a circuit to measure current?',
        options: [
          'In parallel across the battery',
          'In series with the component',
          'Disconnected from the circuit',
          'Directly across the battery terminals with no resistor',
        ],
        correctIndex: 1,
        explanation:
          'An ammeter has very low resistance and must be connected in series so the same current flows through it.',
      },
      {
        question:
          'What happens if you connect a wire directly from the positive to negative terminal of a battery with zero resistance?',
        options: [
          'The current drops to zero',
          'A dangerous short circuit occurs with very high current',
          'The voltage doubles',
          'Nothing happens',
        ],
        correctIndex: 1,
        explanation:
          'Near-zero resistance causes I = V / R to spike dangerously, creating a short circuit.',
      },
    ],
  },
  {
    slug: 'simple-pendulum',
    title: 'Simple Pendulum',
    description:
      'Investigate how string length affects the oscillation period of a simple pendulum using T = 2π√(L/g).',
    category: 'mechanics',
    difficulty: 'beginner',
    objectives: [
      'Set up small-angle oscillations (θ₀ ≤ 15°) for accurate harmonic motion.',
      'Use a virtual stopwatch to measure the period T of a 1.0 m pendulum.',
      'Observe how changing string length L changes the period T.',
    ],
    canvasConfig: {
      width: 800,
      height: 500,
      gravity: 9.81,
      availableTools: ['stopwatch', 'protractor', 'length_slider', 'mass_slider'],
      initialParameters: {
        length: 1.0,
        mass: 0.5,
        angleDeg: 10,
      },
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Set Length & Small Release Angle',
        instruction:
          'Adjust the string length to 1.0 m and pull the bob to a small angle of 10° (≤ 15°).',
        hint: 'Use the length slider to set L = 1.0 m and keep the release angle at or below 15°.',
        validationRule: {
          type: 'PENDULUM_SETUP',
          requiredComponents: ['pendulum_bob', 'protractor'],
          targetMetrics: {
            length: { value: 1.0, tolerance: 0.05 },
            angleDeg: { value: 10, tolerance: 5 },
          },
          forbiddenStates: ['ANGLE_TOO_LARGE'],
        },
      },
      {
        stepNumber: 2,
        title: 'Measure Period for L = 1.0 m',
        instruction:
          'Release the pendulum and use the virtual stopwatch to record the period T (≈ 2.01 s).',
        hint: 'Start the stopwatch as the bob passes its lowest point and stop it after one full oscillation.',
        validationRule: {
          type: 'PENDULUM_MEASURE',
          requiredComponents: ['pendulum_bob', 'stopwatch'],
          targetMetrics: {
            length: { value: 1.0, tolerance: 0.05 },
            period: { value: 2.01, tolerance: 0.15 },
          },
          forbiddenStates: ['ANGLE_TOO_LARGE'],
        },
      },
      {
        stepNumber: 3,
        title: 'Increase Length to 2.0 m',
        instruction:
          'Increase the string length to 2.0 m, release at ≤ 15°, and measure the new period T (≈ 2.84 s).',
        hint: 'Notice that doubling length increases period by a factor of √2 ≈ 1.414.',
        validationRule: {
          type: 'PENDULUM_MEASURE',
          requiredComponents: ['pendulum_bob', 'stopwatch'],
          targetMetrics: {
            length: { value: 2.0, tolerance: 0.05 },
            period: { value: 2.84, tolerance: 0.2 },
          },
          forbiddenStates: ['ANGLE_TOO_LARGE'],
        },
      },
    ],
    quizQuestions: [
      {
        question:
          'Which factor determines the period of an ideal simple pendulum at small angles?',
        options: [
          'Mass of the bob only',
          'String length and gravitational acceleration',
          'Color of the bob',
          'Release angle only',
        ],
        correctIndex: 1,
        explanation:
          'The period T = 2π√(L/g) depends only on string length L and gravity g, not on the bob mass.',
      },
      {
        question:
          'Why do we keep the release angle small (≤ 15°) in the simple pendulum lab?',
        options: [
          'So the string does not break',
          'So sin(θ) ≈ θ holds for simple harmonic motion',
          'To increase air resistance',
          'To make the bob heavier',
        ],
        correctIndex: 1,
        explanation:
          'The small-angle approximation sin(θ) ≈ θ (in radians) is required for T = 2π√(L/g) to be accurate.',
      },
      {
        question: 'If you quadruple the length of a pendulum (4L), its period becomes:',
        options: ['Half as long', 'The same', 'Twice as long', 'Four times as long'],
        correctIndex: 2,
        explanation: 'Since T ∝ √L, √4 = 2, so the period doubles.',
      },
    ],
  },
  {
    slug: 'hookes-law',
    title: "Hooke's Law",
    description:
      'Hang slotted masses on a vertical spring and measure extension Δx with a virtual ruler to verify F = -kx.',
    category: 'mechanics',
    difficulty: 'beginner',
    objectives: [
      'Measure spring extension Δx = mg / k using a draggable virtual ruler.',
      'Verify the linear relationship between applied force and spring extension.',
      'Avoid exceeding the spring elastic limit with excessive mass.',
    ],
    canvasConfig: {
      width: 800,
      height: 500,
      gravity: 9.81,
      elasticLimitExtension: 0.35,
      availableTools: ['ruler', 'slotted_mass_0_5kg', 'slotted_mass_1_0kg', 'spring_selector'],
      initialParameters: {
        springConstant: 50,
        mass: 0,
      },
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Hang 0.5 kg Mass on 50 N/m Spring',
        instruction:
          'Select the 50 N/m spring, attach a 0.5 kg mass, and measure the extension Δx (≈ 0.098 m) with the ruler.',
        hint: 'Drag the 0.5 kg mass onto the spring hook, then align the virtual ruler with the pointer.',
        validationRule: {
          type: 'HOOKE_EXTENSION',
          requiredComponents: ['spring', 'slotted_mass_0_5kg', 'ruler'],
          targetMetrics: {
            mass: { value: 0.5, tolerance: 0.02 },
            springConstant: { value: 50, tolerance: 1 },
            extension: { value: 0.098, tolerance: 0.01 },
          },
          forbiddenStates: ['ELASTIC_LIMIT_EXCEEDED'],
        },
      },
      {
        stepNumber: 2,
        title: 'Double the Mass to 1.0 kg',
        instruction:
          'Increase the hanging mass to 1.0 kg on the 50 N/m spring and verify the extension doubles (≈ 0.196 m).',
        hint: 'Double the force means double the extension within the elastic limit.',
        validationRule: {
          type: 'HOOKE_EXTENSION',
          requiredComponents: ['spring', 'slotted_mass_1_0kg', 'ruler'],
          targetMetrics: {
            mass: { value: 1.0, tolerance: 0.02 },
            springConstant: { value: 50, tolerance: 1 },
            extension: { value: 0.196, tolerance: 0.015 },
          },
          forbiddenStates: ['ELASTIC_LIMIT_EXCEEDED'],
        },
      },
      {
        stepNumber: 3,
        title: 'Test a Stiffer 100 N/m Spring',
        instruction:
          'Switch to the 100 N/m spring with the 1.0 kg mass attached and measure the smaller extension (≈ 0.098 m).',
        hint: 'A stiffer spring (larger k) stretches less for the same force: Δx = F / k.',
        validationRule: {
          type: 'HOOKE_EXTENSION',
          requiredComponents: ['spring', 'slotted_mass_1_0kg', 'ruler'],
          targetMetrics: {
            mass: { value: 1.0, tolerance: 0.02 },
            springConstant: { value: 100, tolerance: 1 },
            extension: { value: 0.098, tolerance: 0.01 },
          },
          forbiddenStates: ['ELASTIC_LIMIT_EXCEEDED'],
        },
      },
    ],
    quizQuestions: [
      {
        question:
          'A 1.0 kg mass (g = 9.81 m/s²) hangs on a spring with k = 50 N/m. What is the extension Δx?',
        options: ['0.050 m', '0.196 m', '0.500 m', '5.09 m'],
        correctIndex: 1,
        explanation: 'Δx = mg / k = (1.0 × 9.81) / 50 ≈ 0.196 m.',
      },
      {
        question: 'In Hooke’s Law (F = kx), what does k represent?',
        options: [
          'Kinetic energy of the mass',
          'Spring constant (stiffness in N/m)',
          'Gravitational constant',
          'Total length of the spring',
        ],
        correctIndex: 1,
        explanation: 'k is the spring constant, measuring stiffness in newtons per meter (N/m).',
      },
      {
        question: 'What happens if a spring is stretched beyond its elastic limit?',
        options: [
          'It becomes stiffer forever',
          'It permanently deforms and no longer obeys Hooke’s Law',
          'Its mass increases',
          'Gravity stops acting on it',
        ],
        correctIndex: 1,
        explanation:
          'Beyond the elastic limit, the spring suffers permanent plastic deformation.',
      },
    ],
  },
];

module.exports = experimentsData;
