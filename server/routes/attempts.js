const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');
const auth = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');

// @route   GET api/attempts
// @desc    Get all attempts for current user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const attempts = await TestAttempt.find({ student: req.user.id })
      .populate('test', 'title duration totalMarks')
      .sort({ startTime: -1 });
    res.json(attempts);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/attempts/all
// @desc    Get all attempts (admin only)
// @access  Private/Admin
router.get('/all', auth, roleAuth(['admin']), async (req, res) => {
  try {
    const attempts = await TestAttempt.find()
      .populate('test', 'title duration totalMarks')
      .populate('student', 'name email')
      .sort({ startTime: -1 });
    res.json(attempts);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/attempts/:id
// @desc    Get attempt by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const attempt = await TestAttempt.findById(req.params.id)
      .populate('test')
      .populate('student', 'name email');
    
    if (!attempt) {
      return res.status(404).json({ msg: 'Attempt not found' });
    }
    
    // Check if user is admin or the student who made the attempt
    if (req.user.role !== 'admin' && attempt.student._id.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized to view this attempt' });
    }
    
    res.json(attempt);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Attempt not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   POST api/attempts
// @desc    Start a new test attempt
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const { testId } = req.body;
    
    if (!testId) {
      return res.status(400).json({ msg: 'Test ID is required' });
    }
    
    // Check if test exists and is active
    const test = await Test.findById(testId);
    
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    // Check if test is active and currently scheduled
    const now = new Date();
    const isScheduled = test.schedules.some(
      schedule => new Date(schedule.startDate) <= now && new Date(schedule.endDate) >= now
    );
    
    if (!test.isActive || !isScheduled) {
      return res.status(400).json({ msg: 'Test is not currently available' });
    }
    
    // Check if user already has an in-progress attempt
    const existingAttempt = await TestAttempt.findOne({
      student: req.user.id,
      test: testId,
      status: 'in_progress'
    });
    
    if (existingAttempt) {
      return res.json(existingAttempt);
    }
    
    // Create new attempt with initialized answers array
    const answers = test.questions.map(question => ({
      questionId: question._id,
      questionType: question.questionType,
      selectedOptions: [],
      isMarkedForReview: false,
      isAnswered: false
    }));
    
    const newAttempt = new TestAttempt({
      student: req.user.id,
      test: testId,
      startTime: Date.now(),
      answers,
      status: 'in_progress'
    });
    
    const attempt = await newAttempt.save();
    
    res.json(attempt);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/attempts/:id/answer
// @desc    Update an answer in a test attempt
// @access  Private
router.put('/:id/answer', auth, async (req, res) => {
  try {
    const { questionId, selectedOptions, integerAnswer, isMarkedForReview } = req.body;
    
    // Find the attempt
    const attempt = await TestAttempt.findById(req.params.id);
    
    if (!attempt) {
      return res.status(404).json({ msg: 'Attempt not found' });
    }
    
    // Check if user is the student who made the attempt
    if (attempt.student.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized to update this attempt' });
    }
    
    // Check if attempt is still in progress
    if (attempt.status !== 'in_progress') {
      return res.status(400).json({ msg: 'Cannot update a completed or expired attempt' });
    }
    
    // Find the answer to update
    const answerIndex = attempt.answers.findIndex(
      answer => answer.questionId.toString() === questionId
    );
    
    if (answerIndex === -1) {
      return res.status(404).json({ msg: 'Question not found in this attempt' });
    }
    
    // Update the answer
    if (selectedOptions !== undefined) {
      attempt.answers[answerIndex].selectedOptions = selectedOptions;
      attempt.answers[answerIndex].isAnswered = selectedOptions.length > 0;
    }
    
    if (integerAnswer !== undefined) {
      attempt.answers[answerIndex].integerAnswer = integerAnswer;
      attempt.answers[answerIndex].isAnswered = integerAnswer !== null;
    }
    
    if (isMarkedForReview !== undefined) {
      attempt.answers[answerIndex].isMarkedForReview = isMarkedForReview;
    }
    
    await attempt.save();
    
    res.json(attempt);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/attempts/:id/submit
// @desc    Submit a test attempt
// @access  Private
router.put('/:id/submit', auth, async (req, res) => {
  try {
    // Find the attempt
    const attempt = await TestAttempt.findById(req.params.id);
    
    if (!attempt) {
      return res.status(404).json({ msg: 'Attempt not found' });
    }
    
    // Check if user is the student who made the attempt
    if (attempt.student.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized to submit this attempt' });
    }
    
    // Check if attempt is still in progress
    if (attempt.status !== 'in_progress') {
      return res.status(400).json({ msg: 'Cannot submit a completed or expired attempt' });
    }
    
    // Get the test details
    const test = await Test.findById(attempt.test);
    
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    // Calculate scores
    let totalMarksObtained = 0;
    
    // Evaluate each answer
    attempt.answers.forEach((answer, index) => {
      const question = test.questions.find(q => q._id.toString() === answer.questionId.toString());
      
      if (!question) return;
      
      let isCorrect = false;
      
      switch (question.questionType) {
        case 'MCQ':
          if (answer.selectedOptions.length === 1) {
            const selectedOption = answer.selectedOptions[0];
            isCorrect = question.options[selectedOption] && question.options[selectedOption].isCorrect;
          }
          break;
          
        case 'Integer':
          isCorrect = answer.integerAnswer === question.correctInteger;
          break;
          
        case 'MultipleCorrect':
          if (answer.selectedOptions.length > 0) {
            // All selected options must be correct and all correct options must be selected
            const correctOptionIndexes = question.options
              .map((opt, idx) => opt.isCorrect ? idx : -1)
              .filter(idx => idx !== -1);
            
            const selectedCorrectly = answer.selectedOptions.every(idx => 
              question.options[idx] && question.options[idx].isCorrect
            );
            
            const allCorrectSelected = correctOptionIndexes.every(idx => 
              answer.selectedOptions.includes(idx)
            );
            
            isCorrect = selectedCorrectly && allCorrectSelected;
          }
          break;
      }
      
      answer.isCorrect = isCorrect;
      
      if (isCorrect) {
        answer.marksObtained = question.marks;
        totalMarksObtained += question.marks;
      } else if (answer.isAnswered) {
        // Apply negative marking only if answered incorrectly
        answer.marksObtained = -question.negativeMarks;
        totalMarksObtained -= question.negativeMarks;
      } else {
        answer.marksObtained = 0;
      }
    });
    
    // Update attempt with results
    attempt.status = 'completed';
    attempt.endTime = Date.now();
    attempt.totalMarksObtained = Math.max(0, totalMarksObtained); // Ensure total marks is not negative
    attempt.percentage = (Math.max(0, totalMarksObtained) / test.totalMarks) * 100;
    attempt.isPassed = test.passingMarks ? totalMarksObtained >= test.passingMarks : null;
    
    await attempt.save();
    
    res.json(attempt);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/attempts/:id/expire
// @desc    Mark a test attempt as expired (when time runs out)
// @access  Private
router.put('/:id/expire', auth, async (req, res) => {
  try {
    // Find the attempt
    const attempt = await TestAttempt.findById(req.params.id);
    
    if (!attempt) {
      return res.status(404).json({ msg: 'Attempt not found' });
    }
    
    // Check if user is the student who made the attempt or an admin
    if (attempt.student.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized to expire this attempt' });
    }
    
    // Check if attempt is still in progress
    if (attempt.status !== 'in_progress') {
      return res.status(400).json({ msg: 'Cannot expire a completed or already expired attempt' });
    }
    
    // Mark as expired and auto-submit
    attempt.status = 'expired';
    attempt.endTime = Date.now();
    
    // Get the test details for scoring
    const test = await Test.findById(attempt.test);
    
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    // Calculate scores (same logic as submit)
    let totalMarksObtained = 0;
    
    // Evaluate each answer
    attempt.answers.forEach((answer, index) => {
      const question = test.questions.find(q => q._id.toString() === answer.questionId.toString());
      
      if (!question) return;
      
      let isCorrect = false;
      
      switch (question.questionType) {
        case 'MCQ':
          if (answer.selectedOptions.length === 1) {
            const selectedOption = answer.selectedOptions[0];
            isCorrect = question.options[selectedOption] && question.options[selectedOption].isCorrect;
          }
          break;
          
        case 'Integer':
          isCorrect = answer.integerAnswer === question.correctInteger;
          break;
          
        case 'MultipleCorrect':
          if (answer.selectedOptions.length > 0) {
            // All selected options must be correct and all correct options must be selected
            const correctOptionIndexes = question.options
              .map((opt, idx) => opt.isCorrect ? idx : -1)
              .filter(idx => idx !== -1);
            
            const selectedCorrectly = answer.selectedOptions.every(idx => 
              question.options[idx] && question.options[idx].isCorrect
            );
            
            const allCorrectSelected = correctOptionIndexes.every(idx => 
              answer.selectedOptions.includes(idx)
            );
            
            isCorrect = selectedCorrectly && allCorrectSelected;
          }
          break;
      }
      
      answer.isCorrect = isCorrect;
      
      if (isCorrect) {
        answer.marksObtained = question.marks;
        totalMarksObtained += question.marks;
      } else if (answer.isAnswered) {
        // Apply negative marking only if answered incorrectly
        answer.marksObtained = -question.negativeMarks;
        totalMarksObtained -= question.negativeMarks;
      } else {
        answer.marksObtained = 0;
      }
    });
    
    // Update attempt with results
    attempt.totalMarksObtained = Math.max(0, totalMarksObtained); // Ensure total marks is not negative
    attempt.percentage = (Math.max(0, totalMarksObtained) / test.totalMarks) * 100;
    attempt.isPassed = test.passingMarks ? totalMarksObtained >= test.passingMarks : null;
    
    await attempt.save();
    
    res.json(attempt);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;