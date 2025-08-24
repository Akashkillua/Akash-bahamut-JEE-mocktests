# JEE Test Platform - Backend API

This is the backend API for the JEE Test Platform application. It provides endpoints for user authentication, test management, and test attempts.

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
  - Request: `{ name, email, password, role }`
  - Response: `{ token }`

- `POST /api/auth/login` - Login a user
  - Request: `{ email, password }`
  - Response: `{ token, user: { id, name, email, role } }`

- `GET /api/auth/me` - Get current user
  - Headers: `x-auth-token: <token>`
  - Response: `{ id, name, email, role, active, createdAt }`

### Users

- `GET /api/users` - Get all users (admin only)
  - Headers: `x-auth-token: <token>`
  - Response: `[{ id, name, email, role, active, createdAt }]`

- `GET /api/users/:id` - Get user by ID (admin only)
  - Headers: `x-auth-token: <token>`
  - Response: `{ id, name, email, role, active, createdAt }`

- `POST /api/users` - Create a new user (admin only)
  - Headers: `x-auth-token: <token>`
  - Request: `{ name, email, password, role, active }`
  - Response: `{ id, name, email, role, active }`

- `PUT /api/users/:id` - Update a user (admin only)
  - Headers: `x-auth-token: <token>`
  - Request: `{ name, email, role, active, password }`
  - Response: `{ id, name, email, role, active, createdAt }`

- `DELETE /api/users/:id` - Delete a user (admin only)
  - Headers: `x-auth-token: <token>`
  - Response: `{ msg: 'User removed' }`

- `GET /api/users/:id/attempts` - Get all test attempts for a user
  - Headers: `x-auth-token: <token>`
  - Response: `[{ id, test, startTime, endTime, status, totalMarksObtained, percentage, isPassed }]`

### Tests

- `GET /api/tests` - Get all tests
  - Headers: `x-auth-token: <token>`
  - Response: `[{ id, title, description, duration, totalMarks, passingMarks, isActive, schedules, createdAt, updatedAt }]`

- `GET /api/tests/:id` - Get test by ID
  - Headers: `x-auth-token: <token>`
  - Response: `{ id, title, description, duration, totalMarks, passingMarks, isActive, schedules, questions, createdAt, updatedAt }`

- `POST /api/tests` - Create a test (admin only)
  - Headers: `x-auth-token: <token>`
  - Request: `{ title, description, duration, totalMarks, passingMarks, isActive, schedules, questions }`
  - Response: `{ id, title, description, duration, totalMarks, passingMarks, isActive, schedules, questions, createdAt, updatedAt }`

- `PUT /api/tests/:id` - Update a test (admin only)
  - Headers: `x-auth-token: <token>`
  - Request: `{ title, description, duration, totalMarks, passingMarks, isActive, schedules, questions }`
  - Response: `{ id, title, description, duration, totalMarks, passingMarks, isActive, schedules, questions, createdAt, updatedAt }`

- `DELETE /api/tests/:id` - Delete a test (admin only)
  - Headers: `x-auth-token: <token>`
  - Response: `{ msg: 'Test removed' }`

- `GET /api/tests/status/active` - Get all active tests
  - Headers: `x-auth-token: <token>`
  - Response: `[{ id, title, description, duration, totalMarks, passingMarks, isActive, schedules, createdAt, updatedAt }]`

- `GET /api/tests/status/upcoming` - Get all upcoming tests
  - Headers: `x-auth-token: <token>`
  - Response: `[{ id, title, description, duration, totalMarks, passingMarks, isActive, schedules, createdAt, updatedAt }]`

- `GET /api/tests/status/past` - Get all past tests
  - Headers: `x-auth-token: <token>`
  - Response: `[{ id, title, description, duration, totalMarks, passingMarks, isActive, schedules, createdAt, updatedAt }]`

### Test Attempts

- `GET /api/attempts` - Get all attempts for current user
  - Headers: `x-auth-token: <token>`
  - Response: `[{ id, test, startTime, endTime, status, totalMarksObtained, percentage, isPassed }]`

- `GET /api/attempts/all` - Get all attempts (admin only)
  - Headers: `x-auth-token: <token>`
  - Response: `[{ id, test, student, startTime, endTime, status, totalMarksObtained, percentage, isPassed }]`

- `GET /api/attempts/:id` - Get attempt by ID
  - Headers: `x-auth-token: <token>`
  - Response: `{ id, test, student, startTime, endTime, status, answers, totalMarksObtained, percentage, isPassed }`

- `POST /api/attempts` - Start a new test attempt
  - Headers: `x-auth-token: <token>`
  - Request: `{ testId }`
  - Response: `{ id, test, student, startTime, status, answers }`

- `PUT /api/attempts/:id/answer` - Update an answer in a test attempt
  - Headers: `x-auth-token: <token>`
  - Request: `{ questionId, selectedOptions, integerAnswer, isMarkedForReview }`
  - Response: `{ id, test, student, startTime, status, answers }`

- `PUT /api/attempts/:id/submit` - Submit a test attempt
  - Headers: `x-auth-token: <token>`
  - Response: `{ id, test, student, startTime, endTime, status, answers, totalMarksObtained, percentage, isPassed }`

- `PUT /api/attempts/:id/expire` - Mark a test attempt as expired
  - Headers: `x-auth-token: <token>`
  - Response: `{ id, test, student, startTime, endTime, status, answers, totalMarksObtained, percentage, isPassed }`

## Setup

1. Install dependencies
   ```
   npm install
   ```

2. Create a `.env` file with the following variables
   ```
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/jee-test-platform
   JWT_SECRET=your_jwt_secret
   ```

3. Run the server
   ```
   npm run server
   ```

4. Seed the database with initial data
   ```
   npm run seed
   ```

## Default Accounts

- Admin: admin@example.com / admin123
- Student: student@example.com / student123