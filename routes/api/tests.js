const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const auth = require('../../middleware/auth');
const admin = require('../../middleware/admin');
const Test = require('../../models/Test');
const Question = require('../../models/Question');
const TestAttempt = require('../../models/TestAttempt');
const User = require('../../models/User');

// @route   POST api/tests
// @desc    Create a test
// @access  Private/Admin
router.post(
  '/',
  [
    auth,
    admin,
    [
      check('title', 'Title is required').not().isEmpty(),
      check('description', 'Description is required').not().isEmpty(),
      check('duration', 'Duration is required and must be a number').isNumeric(),
      check('scheduledFor', 'Scheduled date is required').not().isEmpty(),
      check('scheduledEndTime', 'Scheduled end time is required').not().isEmpty(),
      check('totalMarks', 'Total marks is required and must be a number').isNumeric(),
      check('passingMarks', 'Passing marks is required and must be a number').isNumeric()
    ]
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      description,
      duration,
      scheduledFor,
      scheduledEndTime,
      totalMarks,
      passingMarks,
      isActive
    } = req.body;

    try {
      const newTest = new Test({
        title,
        description,
        duration,
        scheduledFor,
        scheduledEndTime,
        totalMarks,
        passingMarks,
        isActive: isActive !== undefined ? isActive : true,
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

// @route   GET api/tests
// @desc    Get all tests
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    let tests;
    
    if (user.role === 'admin') {
      // Admin can see all tests
      tests = await Test.find().sort({ scheduledFor: -1 });
    } else {
      // Students can only see active tests that are scheduled for now or in the future
      const now = new Date();
      tests = await Test.find({
        isActive: true,
        scheduledEndTime: { $gte: now }
      }).sort({ scheduledFor: 1 });
      
      // Check if student has already attempted each test
      const testsWithAttemptStatus = await Promise.all(
        tests.map(async (test) => {
          const attempt = await TestAttempt.findOne({
            test: test._id,
            student: req.user.id
          });
          
          return {
            ...test._doc,
            hasAttempted: !!attempt,
            attemptStatus: attempt ? attempt.status : null
          };
        })
      );
      
      tests = testsWithAttemptStatus;
    }
    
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
    
    // Check if user is admin or if test is active
    const user = await User.findById(req.user.id).select('-password');
    
    if (user.role !== 'admin' && (!test.isActive || new Date() > test.scheduledEndTime)) {
      return res.status(403).json({ msg: 'Access denied' });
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

// @route   PUT api/tests/:id
// @desc    Update a test
// @access  Private/Admin
router.put('/:id', [auth, admin], async (req, res) => {
  const {
    title,
    description,
    duration,
    scheduledFor,
    scheduledEndTime,
    totalMarks,
    passingMarks,
    isActive
  } = req.body;

  // Build test object
  const testFields = {};
  if (title) testFields.title = title;
  if (description) testFields.description = description;
  if (duration) testFields.duration = duration;
  if (scheduledFor) testFields.scheduledFor = scheduledFor;
  if (scheduledEndTime) testFields.scheduledEndTime = scheduledEndTime;
  if (totalMarks) testFields.totalMarks = totalMarks;
  if (passingMarks) testFields.passingMarks = passingMarks;
  if (isActive !== undefined) testFields.isActive = isActive;

  try {
    let test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }

    // Update
    test = await Test.findByIdAndUpdate(
      req.params.id,
      { $set: testFields },
      { new: true }
    );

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
router.delete('/:id', [auth, admin], async (req, res) => {
  try {
    // Check if test exists
    const test = await Test.findById(req.params.id);
    
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    // Check if test has attempts
    const attempts = await TestAttempt.find({ test: req.params.id });
    
    if (attempts.length > 0) {
      return res.status(400).json({ 
        msg: 'Cannot delete test with existing attempts. Deactivate it instead.' 
      });
    }
    
    // Delete all questions associated with the test
    await Question.deleteMany({ test: req.params.id });
    
    // Delete the test
    await test.remove();
    
    res.json({ msg: 'Test removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Test not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   POST api/tests/:id/approve-retake/:studentId
// @desc    Approve retake for a student
// @access  Private/Admin
router.post('/:id/approve-retake/:studentId', [auth, admin], async (req, res) => {
  try {
    // Check if test exists
    const test = await Test.findById(req.params.id);
    
    if (!test) {
      return res.status(404).json({ msg: 'Test not found' });
    }
    
    // Check if student exists
    const student = await User.findById(req.params.studentId);
    
    if (!student || student.role !== 'student') {
      return res.status(404).json({ msg: 'Student not found' });
    }
    
    // Check if student has attempted the test
    const attempt = await TestAttempt.findOne({
      test: req.params.id,
      student: req.params.studentId
    });
    
    if (!attempt) {
      return res.status(400).json({ msg: 'Student has not attempted this test yet' });
    }
    
    if (attempt.status !== 'completed') {
      return res.status(400).json({ msg: 'Cannot approve retake for an incomplete attempt' });
    }
    
    // Create a new attempt with retake flag
    const newAttempt = new TestAttempt({
      test: req.params.id,
      student: req.params.studentId,
      isRetake: true,
      retakeApprovedBy: req.user.id,
      status: 'in_progress'
    });
    
    await newAttempt.save();
    
    res.json({ msg: 'Retake approved successfully', attempt: newAttempt });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Test or student not found' });
    }
    res.status(500).send('Server Error');
  }
});

module.exports = router;