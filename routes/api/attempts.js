const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const auth = require('../../middleware/auth');
const admin = require('../../middleware/admin');
const Test = require('../../models/Test');
const Question = require('../../models/Question');
const TestAttempt = require('../../models/TestAttempt');
const User = require('../../models/User');

// @route   POST api/attempts/start/:testId
// @desc    Start a test attempt
// @access  Private (Student only)
router.post('/start/:testId', auth, async (req, res) => {
  try {
    // Check if user is a student
    const user = await User.findById(req.user.id).select('-password');
    if (user.role !== 'student') {
      return res.status(403).json({ msg: 'Only students can attempt tests' });
    }
    
    // Check if test exists and is active
    const test = await Test.findById(req.params.testId);
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    if (!test.isActive) {
      return res.status(400).json({ msg: 'This test is not active' });
    }
    
    // Check if test is scheduled for now
    const now = new Date();
    if (now < new Date(test.scheduledFor)) {
      return res.status(400).json({ msg: 'This test has not started yet' });
    }
    
    if (now > new Date(test.scheduledEndTime)) {
      return res.status(400).json({ msg: 'This test has ended' });
    }
    
    // Check if student has already attempted this test
    let attempt = await TestAttempt.findOne({
      test: req.params.testId,
      student: req.user.id,
      status: { $in: ['in_progress', 'completed'] },
      isRetake: false
    });
    
    if (attempt) {
      // If attempt exists and is completed, don't allow another attempt
      if (attempt.status === 'completed') {
        return res.status(400).json({ msg: 'You have already completed this test' });
      }
      
      // If attempt exists and is in progress, return it
      return res.json(attempt);
    }
    
    // Check if there's an approved retake
    attempt = await TestAttempt.findOne({
      test: req.params.testId,
      student: req.user.id,
      isRetake: true,
      status: 'in_progress'
    });
    
    if (attempt) {
      return res.json(attempt);
    }
    
    // Create new attempt
    const newAttempt = new TestAttempt({
      test: req.params.testId,
      student: req.user.id,
      startTime: now,
      status: 'in_progress'
    });
    
    await newAttempt.save();
    
    res.json(newAttempt);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/attempts/:attemptId/questions
// @desc    Get questions for a test attempt
// @access  Private (Student only)
router.get('/:attemptId/questions', auth, async (req, res) => {
  try {
    // Check if attempt exists and belongs to the student
    const attempt = await TestAttempt.findById(req.params.attemptId);
    if (!attempt) {
      return res.status(404).json({ msg: 'Attempt not found' });
    }
    
    if (attempt.student.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    
    // Check if attempt is in progress
    if (attempt.status !== 'in_progress') {
      return res.status(400).json({ msg: 'This attempt is not in progress' });
    }
    
    // Get test details
    const test = await Test.findById(attempt.test);
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    // Check if test time has expired
    const now = new Date();
    const endTime = new Date(attempt.startTime);
    endTime.setMinutes(endTime.getMinutes() + test.duration);
    
    if (now > endTime || now > new Date(test.scheduledEndTime)) {
      // Mark attempt as expired if not already completed
      attempt.status = 'expired';
      attempt.endTime = now;
      await attempt.save();
      
      return res.status(400).json({ msg: 'Test time has expired' });
    }
    
    // Get questions for the test
    const questions = await Question.find({ test: attempt.test }).select('-correctInteger -options.isCorrect');
    
    res.json({
      questions,
      testDetails: {
        title: test.title,
        duration: test.duration,
        startTime: attempt.startTime,
        endTime: endTime < new Date(test.scheduledEndTime) ? endTime : new Date(test.scheduledEndTime)
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/attempts/:attemptId/submit
// @desc    Submit answers for a test attempt
// @access  Private (Student only)
router.post(
  '/:attemptId/submit',
  [
    auth,
    [
      check('answers', 'Answers are required').isArray()
    ]
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    try {
      // Check if attempt exists and belongs to the student
      const attempt = await TestAttempt.findById(req.params.attemptId);
      if (!attempt) {
        return res.status(404).json({ msg: 'Attempt not found' });
      }
      
      if (attempt.student.toString() !== req.user.id) {
        return res.status(403).json({ msg: 'Not authorized' });
      }
      
      // Check if attempt is in progress
      if (attempt.status !== 'in_progress') {
        return res.status(400).json({ msg: 'This attempt is not in progress' });
      }
      
      // Get test details
      const test = await Test.findById(attempt.test);
      if (!test) {
        return res.status(404).json({ msg: 'Test not found' });
      }
      
      // Check if test time has expired
      const now = new Date();
      const endTime = new Date(attempt.startTime);
      endTime.setMinutes(endTime.getMinutes() + test.duration);
      
      if (now > endTime || now > new Date(test.scheduledEndTime)) {
        // Mark attempt as expired
        attempt.status = 'expired';
        attempt.endTime = now;
        await attempt.save();
        
        return res.status(400).json({ msg: 'Test time has expired' });
      }
      
      // Process answers
      const { answers } = req.body;
      let totalMarksObtained = 0;
      
      // Get all questions for the test
      const questions = await Question.find({ test: attempt.test });
      const questionsMap = {};
      questions.forEach(q => {
        questionsMap[q._id.toString()] = q;
      });
      
      // Process each answer
      const processedAnswers = [];
      
      for (const answer of answers) {
        const { questionId, selectedOptions, integerAnswer } = answer;
        const question = questionsMap[questionId];
        
        if (!question) continue;
        
        let isCorrect = false;
        let marksObtained = 0;
        
        // Check if answer is correct based on question type
        if (question.questionType === 'mcq') {
          // For MCQ, check if selected option is correct
          if (selectedOptions && selectedOptions.length === 1) {
            const correctOption = question.options.find(opt => opt.isCorrect);
            isCorrect = correctOption && selectedOptions[0] === correctOption._id.toString();
          }
        } else if (question.questionType === 'multiple_correct') {
          // For multiple correct, all correct options must be selected and no incorrect ones
          if (selectedOptions && selectedOptions.length > 0) {
            const correctOptions = question.options.filter(opt => opt.isCorrect).map(opt => opt._id.toString());
            const incorrectOptions = question.options.filter(opt => !opt.isCorrect).map(opt => opt._id.toString());
            
            // Check if all correct options are selected
            const allCorrectSelected = correctOptions.every(optId => selectedOptions.includes(optId));
            // Check if no incorrect options are selected
            const noIncorrectSelected = !selectedOptions.some(optId => incorrectOptions.includes(optId));
            
            isCorrect = allCorrectSelected && noIncorrectSelected;
          }
        } else if (question.questionType === 'integer') {
          // For integer, check if answer matches correct integer
          isCorrect = integerAnswer !== undefined && integerAnswer === question.correctInteger;
        }
        
        // Calculate marks
        if (isCorrect) {
          marksObtained = question.marks;
        } else if (selectedOptions && selectedOptions.length > 0) {
          // Apply negative marking only if an answer was attempted
          marksObtained = -question.negativeMarks;
        }
        
        totalMarksObtained += marksObtained;
        
        // Add to processed answers
        processedAnswers.push({
          question: questionId,
          selectedOptions: selectedOptions || [],
          integerAnswer,
          isCorrect,
          marksObtained
        });
      }
      
      // Update attempt
      attempt.answers = processedAnswers;
      attempt.totalMarksObtained = Math.max(0, totalMarksObtained); // Ensure total marks is not negative
      attempt.status = 'completed';
      attempt.endTime = now;
      
      await attempt.save();
      
      res.json({
        msg: 'Test submitted successfully',
        attempt: {
          _id: attempt._id,
          totalMarksObtained: attempt.totalMarksObtained,
          status: attempt.status,
          startTime: attempt.startTime,
          endTime: attempt.endTime
        }
      });
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// @route   GET api/attempts/:attemptId/result
// @desc    Get result of a test attempt
// @access  Private
router.get('/:attemptId/result', auth, async (req, res) => {
  try {
    // Get attempt details
    const attempt = await TestAttempt.findById(req.params.attemptId);
    if (!attempt) {
      return res.status(404).json({ msg: 'Attempt not found' });
    }
    
    // Check if user is authorized (student who took the test or an admin)
    const user = await User.findById(req.user.id).select('-password');
    
    if (attempt.student.toString() !== req.user.id && user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    
    // Check if attempt is completed
    if (attempt.status !== 'completed' && attempt.status !== 'expired') {
      return res.status(400).json({ msg: 'Test is not completed yet' });
    }
    
    // Get test details
    const test = await Test.findById(attempt.test);
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    // Get questions with correct answers
    const questions = await Question.find({ test: attempt.test });
    
    // Map questions by ID for easy access
    const questionsMap = {};
    questions.forEach(q => {
      questionsMap[q._id.toString()] = q;
    });
    
    // Prepare result data
    const resultData = {
      testDetails: {
        title: test.title,
        description: test.description,
        totalMarks: test.totalMarks,
        passingMarks: test.passingMarks
      },
      attemptDetails: {
        startTime: attempt.startTime,
        endTime: attempt.endTime,
        totalMarksObtained: attempt.totalMarksObtained,
        status: attempt.status,
        isPassed: attempt.totalMarksObtained >= test.passingMarks
      },
      questions: []
    };
    
    // Add question and answer details
    for (const answer of attempt.answers) {
      const question = questionsMap[answer.question.toString()];
      if (!question) continue;
      
      const questionData = {
        _id: question._id,
        questionText: question.questionText,
        questionType: question.questionType,
        questionImage: question.questionImage,
        marks: question.marks,
        negativeMarks: question.negativeMarks,
        explanation: question.explanation,
        userAnswer: {
          selectedOptions: answer.selectedOptions,
          integerAnswer: answer.integerAnswer,
          isCorrect: answer.isCorrect,
          marksObtained: answer.marksObtained
        }
      };
      
      // Add correct answer details
      if (question.questionType === 'mcq' || question.questionType === 'multiple_correct') {
        questionData.options = question.options;
        questionData.correctOptions = question.options
          .filter(opt => opt.isCorrect)
          .map(opt => opt._id);
      } else if (question.questionType === 'integer') {
        questionData.correctInteger = question.correctInteger;
      }
      
      resultData.questions.push(questionData);
    }
    
    res.json(resultData);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/attempts/student
// @desc    Get all attempts by the logged-in student
// @access  Private (Student only)
router.get('/student', auth, async (req, res) => {
  try {
    // Check if user is a student
    const user = await User.findById(req.user.id).select('-password');
    if (user.role !== 'student') {
      return res.status(403).json({ msg: 'Access denied' });
    }
    
    // Get all attempts by the student
    const attempts = await TestAttempt.find({ student: req.user.id })
      .populate('test', 'title description scheduledFor duration')
      .sort({ startTime: -1 });
    
    res.json(attempts);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/attempts/test/:testId
// @desc    Get all attempts for a specific test
// @access  Private/Admin
router.get('/test/:testId', [auth, admin], async (req, res) => {
  try {
    // Check if test exists
    const test = await Test.findById(req.params.testId);
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    // Get all attempts for the test
    const attempts = await TestAttempt.find({ test: req.params.testId })
      .populate('student', 'name email')
      .sort({ startTime: -1 });
    
    res.json(attempts);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;