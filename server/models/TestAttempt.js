const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const AnswerSchema = new Schema({
  questionId: {
    type: Schema.Types.ObjectId,
    required: true
  },
  questionType: {
    type: String,
    enum: ['MCQ', 'Integer', 'MultipleCorrect'],
    required: true
  },
  selectedOptions: [{
    type: Number
  }],
  integerAnswer: {
    type: Number
  },
  isMarkedForReview: {
    type: Boolean,
    default: false
  },
  isAnswered: {
    type: Boolean,
    default: false
  },
  isCorrect: {
    type: Boolean
  },
  marksObtained: {
    type: Number,
    default: 0
  }
});

const TestAttemptSchema = new Schema({
  student: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  test: {
    type: Schema.Types.ObjectId,
    ref: 'Test',
    required: true
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date
  },
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'expired'],
    default: 'in_progress'
  },
  answers: [AnswerSchema],
  totalMarksObtained: {
    type: Number
  },
  percentage: {
    type: Number
  },
  isPassed: {
    type: Boolean
  }
});

module.exports = mongoose.model('TestAttempt', TestAttemptSchema);