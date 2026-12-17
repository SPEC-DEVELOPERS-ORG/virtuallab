const mongoose = require('mongoose');

const targetMetricSchema = new mongoose.Schema(
  {
    value: {
      type: Number,
      required: true,
    },
    tolerance: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const validationRuleSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      trim: true,
    },
    requiredComponents: {
      type: [String],
      default: [],
    },
    expectedTopology: {
      type: String,
      trim: true,
    },
    targetMetrics: {
      type: Map,
      of: targetMetricSchema,
      default: () => new Map(),
    },
    forbiddenStates: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const stepSchema = new mongoose.Schema(
  {
    stepNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    instruction: {
      type: String,
      required: true,
      trim: true,
    },
    hint: {
      type: String,
      required: true,
      trim: true,
    },
    validationRule: {
      type: validationRuleSchema,
      required: true,
    },
  },
  { _id: false }
);

const quizQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
    },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (opts) => Array.isArray(opts) && opts.length >= 2,
        message: 'Each quiz question must have at least 2 options.',
      },
    },
    correctIndex: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: function (idx) {
          return Array.isArray(this.options) && idx < this.options.length;
        },
        message: 'correctIndex must point to a valid option.',
      },
    },
    explanation: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const experimentSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      default: 'physics',
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    objectives: {
      type: [String],
      default: [],
    },
    canvasConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    steps: {
      type: [stepSchema],
      default: [],
    },
    quizQuestions: {
      type: [quizQuestionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Experiment =
  mongoose.models.Experiment || mongoose.model('Experiment', experimentSchema);

module.exports = Experiment;
