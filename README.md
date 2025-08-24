# Online Test Platform for JEE Mains

A comprehensive online test platform designed specifically for JEE Mains preparation, featuring multiple question types, test scheduling, auto-grading, and detailed analytics.

## Features

### For Students
- User authentication with secure login/registration
- Dashboard with upcoming tests and past results
- Take tests with JEE Mains style questions (MCQ, Integer Type, Multiple Correct)
- Real-time countdown timer for test duration
- Mark questions for review during the test
- Auto-submission when time expires
- Detailed test results with correct answers and explanations
- View test history and performance analytics

### For Administrators
- Comprehensive admin dashboard with statistics
- Create and manage tests with flexible scheduling
- Upload questions in bulk via CSV/JSON
- Add individual questions with different types
- Manage student accounts and view their performance
- Review detailed test attempts by students
- Configure test parameters (duration, marks, passing criteria)

## Technology Stack

### Frontend
- React.js
- React Router for navigation
- React Bootstrap for UI components
- Context API for state management
- Axios for API requests
- Moment.js for date/time handling

### Backend
- Node.js with Express
- MongoDB for database
- JWT for authentication
- Mongoose for data modeling
- Multer for file uploads

## Project Structure

```
├── client/                 # Frontend React application
│   ├── public/             # Static files
│   └── src/                # React source code
│       ├── components/     # Reusable components
│       ├── context/        # Context providers
│       └── pages/          # Page components
├── server/                 # Backend Node.js application
│   ├── config/             # Configuration files
│   ├── controllers/        # Route controllers
│   ├── middleware/         # Custom middleware
│   ├── models/             # Mongoose models
│   └── routes/             # API routes
└── README.md               # Project documentation
```

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB
- npm or yarn

### Installation

1. Clone the repository
   ```
   git clone https://github.com/yourusername/jee-test-platform.git
   cd jee-test-platform
   ```

2. Install backend dependencies
   ```
   cd server
   npm install
   ```

3. Install frontend dependencies
   ```
   cd ../client
   npm install
   ```

4. Create a `.env` file in the server directory with the following variables
   ```
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   ```

5. Start the backend server
   ```
   npm run server
   ```

6. Start the frontend development server
   ```
   npm start
   ```

7. Access the application at `http://localhost:3000`

## Default Admin Account
- Email: akashzoldyck712@gmail.com
- Password: admin123

## License
This project is licensed under the MIT License - see the LICENSE file for details.