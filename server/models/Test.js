const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const QuestionSchema = new Schema({
  questionType: {
    type: String,
    enum: ['MCQ', 'Integer', 'MultipleCorrect'],
    required: true
  },
  questionText: {
    type: String,
    required: true
  },
  questionImage: {
    type: String
  },
  options: [{
    text: String,
    isCorrect: Boolean
  }],
  correctInteger: {
    type: Number
  },
  marks: {
    type: Number,
    required: true,
    default: 4
  },
  negativeMarks: {
    type: Number,
    default: 1
  },
  explanation: {
    type: String
  }
});

const ScheduleSchema = new Schema({
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  }
});

const TestSchema = new Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String
  },
  duration: {
    type: Number,  // in minutes
    required: true
  },
  totalMarks: {
    type: Number,
    required: true
  },
  passingMarks: {
    type: Number
  },
  isActive: {
    type: Boolean,
    default: true
  },
  schedules: [ScheduleSchema],
  questions: [QuestionSchema],
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Test', TestSchema);