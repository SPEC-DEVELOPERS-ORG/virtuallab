const mongoose = require('mongoose');

const mistakeSchema = new mongoose.Schema(
  {
    stepNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    code: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const studentProgressSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    experimentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Experiment',
      required: true,
    },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
    },
    currentStep: {
      type: Number,
      default: 1,
      min: 1,
    },
    completedSteps: {
      type: [Number],
      default: [],
    },
    mistakes: {
      type: [mistakeSchema],
      default: [],
    },
    hintsUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
    timeSpentSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    quizScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    labScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    totalScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Each student has at most one progress record per experiment
studentProgressSchema.index({ studentId: 1, experimentId: 1 }, { unique: true });

const StudentProgress =
  mongoose.models.StudentProgress ||
  mongoose.model('StudentProgress', studentProgressSchema);

module.exports = StudentProgress;
