const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const auth = require('../../middleware/auth');
const admin = require('../../middleware/admin');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const Question = require('../../models/Question');
const Test = require('../../models/Test');

// Set up multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Accept images and CSV files
  if (
    file.mimetype === 'image/jpeg' ||
    file.mimetype === 'image/png' ||
    file.mimetype === 'text/csv'
  ) {
    cb(null, true);
  } else {
    cb(new Error('Unsupported file format'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
});

// @route   POST api/questions
// @desc    Create a question
// @access  Private/Admin
router.post(
  '/',
  [
    auth,
    admin,
    upload.single('questionImage'),
    [
      check('test', 'Test ID is required').not().isEmpty(),
      check('questionText', 'Question text is required').not().isEmpty(),
      check('questionType', 'Question type is required').isIn(['mcq', 'integer', 'multiple_correct']),
      check('marks', 'Marks must be a number').isNumeric()
    ]
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // Delete uploaded file if validation fails
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      // Check if test exists
      const test = await Test.findById(req.body.test);
      if (!test) {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(404).json({ msg: 'Test not found' });
      }

      const {
        test: testId,
        questionText,
        questionType,
        options,
        correctInteger,
        marks,
        negativeMarks,
        explanation
      } = req.body;

      // Create question object
      const questionFields = {
        test: testId,
        questionText,
        questionType,
        marks: marks || 4,
        negativeMarks: negativeMarks || 1
      };

      // Add question image if uploaded
      if (req.file) {
        questionFields.questionImage = req.file.path;
      }

      // Add options for MCQ or multiple correct questions
      if (questionType === 'mcq' || questionType === 'multiple_correct') {
        if (!options) {
          if (req.file) {
            fs.unlinkSync(req.file.path);
          }
          return res.status(400).json({ msg: 'Options are required for this question type' });
        }

        // Parse options from JSON string
        let parsedOptions;
        try {
          parsedOptions = JSON.parse(options);
        } catch (err) {
          if (req.file) {
            fs.unlinkSync(req.file.path);
          }
          return res.status(400).json({ msg: 'Invalid options format' });
        }

        questionFields.options = parsedOptions;

        // Validate options
        if (questionType === 'mcq') {
          const correctCount = parsedOptions.filter(opt => opt.isCorrect).length;
          if (correctCount !== 1) {
            if (req.file) {
              fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ msg: 'MCQ must have exactly one correct answer' });
          }
        } else if (questionType === 'multiple_correct') {
          const correctCount = parsedOptions.filter(opt => opt.isCorrect).length;
          if (correctCount < 1) {
            if (req.file) {
              fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ msg: 'Multiple correct question must have at least one correct answer' });
          }
        }
      } else if (questionType === 'integer') {
        if (correctInteger === undefined) {
          if (req.file) {
            fs.unlinkSync(req.file.path);
          }
          return res.status(400).json({ msg: 'Correct integer answer is required for integer type questions' });
        }
        questionFields.correctInteger = correctInteger;
      }

      // Add explanation if provided
      if (explanation) {
        questionFields.explanation = explanation;
      }

      const question = new Question(questionFields);
      await question.save();

      res.json(question);
    } catch (err) {
      console.error(err.message);
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).send('Server Error');
    }
  }
);

// @route   POST api/questions/bulk/:testId
// @desc    Upload questions in bulk via CSV
// @access  Private/Admin
router.post(
  '/bulk/:testId',
  [auth, admin, upload.single('questionsFile')],
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ msg: 'No file uploaded' });
      }

      // Check if test exists
      const test = await Test.findById(req.params.testId);
      if (!test) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ msg: 'Test not found' });
      }

      // Read CSV file
      const fileContent = fs.readFileSync(req.file.path, 'utf8');
      const lines = fileContent.split('\n');
      
      // Skip header row
      const header = lines[0].split(',');
      
      // Validate CSV structure
      const requiredColumns = ['questionText', 'questionType', 'marks', 'negativeMarks'];
      for (const column of requiredColumns) {
        if (!header.includes(column)) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({ msg: `CSV missing required column: ${column}` });
        }
      }
      
      const questions = [];
      const errors = [];
      
      // Process each line
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue; // Skip empty lines
        
        const values = lines[i].split(',');
        if (values.length !== header.length) {
          errors.push(`Line ${i + 1}: Column count mismatch`);
          continue;
        }
        
        // Create question object from CSV row
        const questionData = {};
        header.forEach((column, index) => {
          questionData[column.trim()] = values[index].trim();
        });
        
        // Basic validation
        if (!questionData.questionText || !questionData.questionType) {
          errors.push(`Line ${i + 1}: Missing required fields`);
          continue;
        }
        
        // Create question object
        const questionFields = {
          test: req.params.testId,
          questionText: questionData.questionText,
          questionType: questionData.questionType,
          marks: parseFloat(questionData.marks) || 4,
          negativeMarks: parseFloat(questionData.negativeMarks) || 1
        };
        
        // Handle different question types
        if (questionData.questionType === 'integer') {
          if (!questionData.correctInteger) {
            errors.push(`Line ${i + 1}: Missing correctInteger for integer question`);
            continue;
          }
          questionFields.correctInteger = parseInt(questionData.correctInteger);
        } else if (['mcq', 'multiple_correct'].includes(questionData.questionType)) {
          // Parse options from CSV
          // Format expected: option1|option2|option3, with * marking correct options
          // Example: Apple|*Orange|Banana - Orange is correct
          if (!questionData.options) {
            errors.push(`Line ${i + 1}: Missing options for ${questionData.questionType} question`);
            continue;
          }
          
          const optionsText = questionData.options.split('|');
          const parsedOptions = optionsText.map(opt => {
            const isCorrect = opt.startsWith('*');
            return {
              text: isCorrect ? opt.substring(1) : opt,
              isCorrect
            };
          });
          
          // Validate options
          if (questionData.questionType === 'mcq') {
            const correctCount = parsedOptions.filter(opt => opt.isCorrect).length;
            if (correctCount !== 1) {
              errors.push(`Line ${i + 1}: MCQ must have exactly one correct answer`);
              continue;
            }
          } else if (questionData.questionType === 'multiple_correct') {
            const correctCount = parsedOptions.filter(opt => opt.isCorrect).length;
            if (correctCount < 1) {
              errors.push(`Line ${i + 1}: Multiple correct question must have at least one correct answer`);
              continue;
            }
          }
          
          questionFields.options = parsedOptions;
        }
        
        // Add explanation if provided
        if (questionData.explanation) {
          questionFields.explanation = questionData.explanation;
        }
        
        questions.push(questionFields);
      }
      
      // Save questions to database
      if (questions.length > 0) {
        await Question.insertMany(questions);
      }
      
      // Delete the uploaded file
      fs.unlinkSync(req.file.path);
      
      res.json({
        success: true,
        questionsAdded: questions.length,
        errors: errors.length > 0 ? errors : null
      });
    } catch (err) {
      console.error(err.message);
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).send('Server Error');
    }
  }
);

// @route   GET api/questions/test/:testId
// @desc    Get all questions for a test
// @access  Private
router.get('/test/:testId', auth, async (req, res) => {
  try {
    const questions = await Question.find({ test: req.params.testId });
    res.json(questions);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/questions/:id
// @desc    Get question by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    
    if (!question) {
      return res.status(404).json({ msg: 'Question not found' });
    }
    
    res.json(question);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Question not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/questions/:id
// @desc    Update a question
// @access  Private/Admin
router.put(
  '/:id',
  [auth, admin, upload.single('questionImage')],
  async (req, res) => {
    try {
      let question = await Question.findById(req.params.id);
      
      if (!question) {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(404).json({ msg: 'Question not found' });
      }
      
      // Build question object
      const questionFields = {};
      
      if (req.body.questionText) questionFields.questionText = req.body.questionText;
      if (req.body.marks) questionFields.marks = req.body.marks;
      if (req.body.negativeMarks) questionFields.negativeMarks = req.body.negativeMarks;
      if (req.body.explanation) questionFields.explanation = req.body.explanation;
      
      // Update question image if uploaded
      if (req.file) {
        // Delete old image if exists
        if (question.questionImage) {
          try {
            fs.unlinkSync(question.questionImage);
          } catch (err) {
            console.error('Error deleting old image:', err);
          }
        }
        questionFields.questionImage = req.file.path;
      }
      
      // Update options for MCQ or multiple correct questions
      if (req.body.options && (question.questionType === 'mcq' || question.questionType === 'multiple_correct')) {
        // Parse options from JSON string
        let parsedOptions;
        try {
          parsedOptions = JSON.parse(req.body.options);
        } catch (err) {
          if (req.file) {
            fs.unlinkSync(req.file.path);
          }
          return res.status(400).json({ msg: 'Invalid options format' });
        }
        
        // Validate options
        if (question.questionType === 'mcq') {
          const correctCount = parsedOptions.filter(opt => opt.isCorrect).length;
          if (correctCount !== 1) {
            if (req.file) {
              fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ msg: 'MCQ must have exactly one correct answer' });
          }
        } else if (question.questionType === 'multiple_correct') {
          const correctCount = parsedOptions.filter(opt => opt.isCorrect).length;
          if (correctCount < 1) {
            if (req.file) {
              fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ msg: 'Multiple correct question must have at least one correct answer' });
          }
        }
        
        questionFields.options = parsedOptions;
      }
      
      // Update correct integer for integer type questions
      if (req.body.correctInteger !== undefined && question.questionType === 'integer') {
        questionFields.correctInteger = req.body.correctInteger;
      }
      
      // Update
      question = await Question.findByIdAndUpdate(
        req.params.id,
        { $set: questionFields },
        { new: true }
      );
      
      res.json(question);
    } catch (err) {
      console.error(err.message);
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).send('Server Error');
    }
  }
);

// @route   DELETE api/questions/:id
// @desc    Delete a question
// @access  Private/Admin
router.delete('/:id', [auth, admin], async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    
    if (!question) {
      return res.status(404).json({ msg: 'Question not found' });
    }
    
    // Delete question image if exists
    if (question.questionImage) {
      try {
        fs.unlinkSync(question.questionImage);
      } catch (err) {
        console.error('Error deleting question image:', err);
      }
    }
    
    await question.remove();
    
    res.json({ msg: 'Question removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Question not found' });
    }
    res.status(500).send('Server Error');
  }
});

module.exports = router;