const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const mongoose = require('mongoose');

const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');
const auth = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');

// @route   GET api/tests
// @desc    Get all tests
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const tests = await Test.find()
      .select('-questions.options.isCorrect -questions.correctInteger')
      .sort({ createdAt: -1 });
    res.json(tests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/tests/:id
// @desc    Get test by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    // If user is a student, hide correct answers
    if (req.user.role === 'student') {
      const testForStudent = test.toObject();
      testForStudent.questions = testForStudent.questions.map(q => {
        if (q.questionType === 'MCQ' || q.questionType === 'MultipleCorrect') {
          q.options = q.options.map(opt => ({
            text: opt.text,
            _id: opt._id
          }));
        }
        delete q.correctInteger;
        delete q.explanation;
        return q;
      });
      return res.json(testForStudent);
    }
    
    res.json(test);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Test not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   POST api/tests
// @desc    Create a test
// @access  Private/Admin
router.post(
  '/',
  [
    auth,
    roleAuth(['admin']),
    check('title', 'Title is required').not().isEmpty(),
    check('duration', 'Duration is required').isNumeric(),
    check('totalMarks', 'Total marks is required').isNumeric()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { 
        title, 
        description, 
        duration, 
        totalMarks, 
        passingMarks,
        isActive,
        schedules,
        questions 
      } = req.body;

      // Create new test
      const newTest = new Test({
        title,
        description,
        duration,
        totalMarks,
        passingMarks,
        isActive,
        schedules,
        questions,
        createdBy: req.user.id
      });

      const test = await newTest.save();

      res.json(test);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// @route   PUT api/tests/:id
// @desc    Update a test
// @access  Private/Admin
router.put('/:id', auth, roleAuth(['admin']), async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }

    // Update fields
    const { 
      title, 
      description, 
      duration, 
      totalMarks, 
      passingMarks,
      isActive,
      schedules,
      questions 
    } = req.body;

    if (title) test.title = title;
    if (description !== undefined) test.description = description;
    if (duration) test.duration = duration;
    if (totalMarks) test.totalMarks = totalMarks;
    if (passingMarks !== undefined) test.passingMarks = passingMarks;
    if (isActive !== undefined) test.isActive = isActive;
    if (schedules) test.schedules = schedules;
    if (questions) test.questions = questions;

    test.updatedAt = Date.now();

    await test.save();

    res.json(test);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Test not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   DELETE api/tests/:id
// @desc    Delete a test
// @access  Private/Admin
router.delete('/:id', auth, roleAuth(['admin']), async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }

    // Check if there are any attempts for this test
    const attempts = await TestAttempt.find({ test: req.params.id });
    if (attempts.length > 0) {
      return res.status(400).json({ 
        msg: 'Cannot delete test with existing attempts. Consider deactivating it instead.' 
      });
    }

    await Test.findByIdAndRemove(req.params.id);

    res.json({ msg: 'Test removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Test not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   GET api/tests/active
// @desc    Get all active tests
// @access  Private
router.get('/status/active', auth, async (req, res) => {
  try {
    const now = new Date();
    
    // Find tests that are active and have a schedule that includes the current time
    const tests = await Test.find({
      isActive: true,
      schedules: {
        $elemMatch: {
          startDate: { $lte: now },
          endDate: { $gte: now }
        }
      }
    }).select('-questions');
    
    res.json(tests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/tests/upcoming
// @desc    Get all upcoming tests
// @access  Private
router.get('/status/upcoming', auth, async (req, res) => {
  try {
    const now = new Date();
    
    // Find tests that are active and have a schedule that starts in the future
    const tests = await Test.find({
      isActive: true,
      schedules: {
        $elemMatch: {
          startDate: { $gt: now }
        }
      }
    }).select('-questions');
    
    res.json(tests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/tests/past
// @desc    Get all past tests
// @access  Private
router.get('/status/past', auth, async (req, res) => {
  try {
    const now = new Date();
    
    // Find tests where all schedules have ended
    const tests = await Test.find({
      schedules: {
        $not: {
          $elemMatch: {
            endDate: { $gte: now }
          }
        }
      }
    }).select('-questions');
    
    res.json(tests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;