const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const QuestionSchema = new Schema({
  test: {
    type: Schema.Types.ObjectId,
    ref: 'test',
    required: true
  },
  questionText: {
    type: String,
    required: true
  },
  questionImage: {
    type: String,  // URL to image if question has an image
  },
  questionType: {
    type: String,
    enum: ['mcq', 'integer', 'multiple_correct'],
    required: true
  },
  options: [{
    text: String,
    image: String,
    isCorrect: Boolean
  }],
  correctInteger: {
    type: Number,  // For integer type questions
  },
  marks: {
    type: Number,
    required: true,
    default: 4
  },
  negativeMarks: {
    type: Number,
    default: 1  // Default negative marking as per JEE Mains
  },
  explanation: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Validation for question types
QuestionSchema.pre('save', function(next) {
  if (this.questionType === 'mcq' || this.questionType === 'multiple_correct') {
    if (!this.options || this.options.length === 0) {
      return next(new Error('Options are required for MCQ or multiple correct questions'));
    }
    
    // For MCQ, ensure exactly one correct answer
    if (this.questionType === 'mcq') {
      const correctCount = this.options.filter(opt => opt.isCorrect).length;
      if (correctCount !== 1) {
        return next(new Error('MCQ must have exactly one correct answer'));
      }
    }
    
    // For multiple correct, ensure at least one correct answer
    if (this.questionType === 'multiple_correct') {
      const correctCount = this.options.filter(opt => opt.isCorrect).length;
      if (correctCount < 1) {
        return next(new Error('Multiple correct question must have at least one correct answer'));
      }
    }
  } else if (this.questionType === 'integer') {
    if (this.correctInteger === undefined) {
      return next(new Error('Correct integer answer is required for integer type questions'));
    }
  }
  
  next();
});

module.exports = mongoose.model('question', QuestionSchema);