const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const AnswerSchema = new Schema({
  question: {
    type: Schema.Types.ObjectId,
    ref: 'question',
    required: true
  },
  selectedOptions: [{
    type: Schema.Types.ObjectId
  }],
  integerAnswer: {
    type: Number
  },
  isCorrect: {
    type: Boolean,
    default: false
  },
  marksObtained: {
    type: Number,
    default: 0
  }
});

const TestAttemptSchema = new Schema({
  test: {
    type: Schema.Types.ObjectId,
    ref: 'test',
    required: true
  },
  student: {
    type: Schema.Types.ObjectId,
    ref: 'user',
    required: true
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date
  },
  answers: [AnswerSchema],
  totalMarksObtained: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'expired'],
    default: 'in_progress'
  },
  isRetake: {
    type: Boolean,
    default: false
  },
  retakeApprovedBy: {
    type: Schema.Types.ObjectId,
    ref: 'user'
  }
});

// Ensure a student can only have one active attempt per test
TestAttemptSchema.index({ test: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('testAttempt', TestAttemptSchema);