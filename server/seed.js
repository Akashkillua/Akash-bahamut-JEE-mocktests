const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load models
const User = require('./models/User');
const Test = require('./models/Test');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/jee-test-platform', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('MongoDB Connected for seeding'))
  .catch(err => {
    console.log('MongoDB Connection Error:', err);
    process.exit(1);
  });

// Create admin user
const createAdminUser = async () => {
  try {
    // Check if admin already exists
    const adminExists = await User.findOne({ email: 'akashzoldyck712@gmail.com' });
    
    if (adminExists) {
      console.log('Admin user already exists');
      return;
    }
    
    // Create admin user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);
    
    const admin = new User({
      name: 'Admin User',
      email: 'akashzoldyck712@gmail.com',
      password: hashedPassword,
      role: 'admin'
    });
    
    await admin.save();
    console.log('Admin user created successfully');
  } catch (err) {
    console.error('Error creating admin user:', err.message);
  }
};

// Create sample test
const createSampleTest = async () => {
  try {
    // Check if sample test already exists
    const testExists = await Test.findOne({ title: 'Sample JEE Mains Test' });
    
    if (testExists) {
      console.log('Sample test already exists');
      return;
    }
    
    // Get admin user
    const admin = await User.findOne({ role: 'admin' });
    
    if (!admin) {
      console.log('Admin user not found. Create admin user first.');
      return;
    }
    
    // Create sample test
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const nextWeekEnd = new Date(nextWeek);
    nextWeekEnd.setDate(nextWeekEnd.getDate() + 1);
    
    const sampleTest = new Test({
      title: 'Sample JEE Mains Test',
      description: 'A sample test with different question types for demonstration',
      duration: 180, // 3 hours
      totalMarks: 300,
      passingMarks: 100,
      isActive: true,
      schedules: [
        {
          startDate: now,
          endDate: tomorrow
        },
        {
          startDate: nextWeek,
          endDate: nextWeekEnd
        }
      ],
      questions: [
        {
          questionType: 'MCQ',
          questionText: 'If the sum of the roots of the quadratic equation x² + px + q = 0 is equal to the sum of the squares of their reciprocals, then:',
          options: [
            { text: 'p² = q', isCorrect: false },
            { text: 'p² = 4q', isCorrect: true },
            { text: 'p² = 2q', isCorrect: false },
            { text: 'p² = 3q', isCorrect: false }
          ],
          marks: 4,
          negativeMarks: 1,
          explanation: 'If α and β are the roots, then α + β = -p and αβ = q. The sum of squares of reciprocals is (1/α)² + (1/β)² = (α² + β²)/(αβ)². Using the identity α² + β² = (α + β)² - 2αβ, we get p² = 4q.'
        },
        {
          questionType: 'Integer',
          questionText: 'A particle moves along the x-axis such that its position at time t is given by x(t) = 2t³ - 15t² + 36t - 10. The number of times the particle changes its direction of motion in the interval t ∈ [0, 5] is:',
          correctInteger: 2,
          marks: 4,
          negativeMarks: 0,
          explanation: 'The direction of motion changes when velocity is zero. Velocity v(t) = dx/dt = 6t² - 30t + 36. Solving v(t) = 0, we get t = 2 and t = 3. So the particle changes direction twice in the interval [0, 5].'
        },
        {
          questionType: 'MultipleCorrect',
          questionText: 'Which of the following statements about electromagnetic waves are correct?',
          options: [
            { text: 'They are transverse waves', isCorrect: true },
            { text: 'They can propagate in vacuum', isCorrect: true },
            { text: 'The speed of all electromagnetic waves in vacuum is the same', isCorrect: true },
            { text: 'They are longitudinal waves', isCorrect: false }
          ],
          marks: 4,
          negativeMarks: 1,
          explanation: 'Electromagnetic waves are transverse waves that can propagate in vacuum. All electromagnetic waves travel at the same speed in vacuum (speed of light). They are not longitudinal waves.'
        },
        {
          questionType: 'MCQ',
          questionText: 'The hybridization of carbon atoms in benzene is:',
          options: [
            { text: 'sp', isCorrect: false },
            { text: 'sp²', isCorrect: true },
            { text: 'sp³', isCorrect: false },
            { text: 'dsp²', isCorrect: false }
          ],
          marks: 4,
          negativeMarks: 1,
          explanation: 'In benzene, each carbon atom is bonded to three atoms (two carbon atoms and one hydrogen atom) in a trigonal planar arrangement, which corresponds to sp² hybridization.'
        },
        {
          questionType: 'Integer',
          questionText: 'The number of ways to arrange the letters of the word "MATHEMATICS" such that no two identical letters are adjacent is:',
          correctInteger: 11880,
          marks: 4,
          negativeMarks: 0,
          explanation: 'The word "MATHEMATICS" has 11 letters with M (2 times), A (2 times), T (2 times), H (1 time), E (1 time), I (1 time), C (1 time), S (1 time). Using combinatorial methods and the principle of inclusion-exclusion, we get 11880 arrangements.'
        }
      ],
      createdBy: admin._id,
      createdAt: now,
      updatedAt: now
    });
    
    await sampleTest.save();
    console.log('Sample test created successfully');
  } catch (err) {
    console.error('Error creating sample test:', err.message);
  }
};

// Create sample student
const createSampleStudent = async () => {
  try {
    // Check if student already exists
    const studentExists = await User.findOne({ email: 'student@example.com' });
    
    if (studentExists) {
      console.log('Sample student already exists');
      return;
    }
    
    // Create student user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('student123', salt);
    
    const student = new User({
      name: 'Sample Student',
      email: 'student@example.com',
      password: hashedPassword,
      role: 'student'
    });
    
    await student.save();
    console.log('Sample student created successfully');
  } catch (err) {
    console.error('Error creating sample student:', err.message);
  }
};

// Run seeding functions
const seedDatabase = async () => {
  try {
    await createAdminUser();
    await createSampleStudent();
    await createSampleTest();
    
    console.log('Database seeding completed');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding database:', err.message);
    process.exit(1);
  }
};

seedDatabase();