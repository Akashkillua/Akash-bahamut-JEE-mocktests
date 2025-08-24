import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Container } from 'react-bootstrap';
import 'bootstrap/dist/css/bootstrap.min.css';

// Components
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/routing/ProtectedRoute';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import TestList from './pages/TestList';
import TestDetails from './pages/TestDetails';
import TakeTest from './pages/TakeTest';
import TestResult from './pages/TestResult';
import ChangePassword from './pages/ChangePassword';
import NotFound from './pages/NotFound';

// Admin Pages
import TestManagement from './pages/admin/TestManagement';
import StudentManagement from './pages/admin/StudentManagement';
import TestAttemptView from './pages/admin/TestAttemptView';

// Context
import { useAuth } from './context/AuthContext';

function App() {
  return (
    <>
      <Header />
      <Container className="py-4">
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* Protected Routes - Student */}
          <Route element={<ProtectedRoute allowedRoles={['student', 'admin']} />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/tests" element={<TestList />} />
            <Route path="/tests/:testId" element={<TestDetails />} />
            <Route path="/take-test/:attemptId" element={<TakeTest />} />
            <Route path="/results/:attemptId" element={<TestResult />} />
            <Route path="/change-password" element={<ChangePassword />} />
          </Route>
          
          {/* Protected Routes - Admin */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/tests" element={<TestList />} />
            <Route path="/admin/tests/create" element={<TestManagement />} />
            <Route path="/admin/tests/:id" element={<TestDetails />} />
            <Route path="/admin/tests/:id/edit" element={<TestManagement />} />
            <Route path="/admin/students" element={<AdminDashboard />} />
            <Route path="/admin/students/create" element={<StudentManagement />} />
            <Route path="/admin/students/:id" element={<StudentManagement />} />
            <Route path="/admin/students/:id/edit" element={<StudentManagement />} />
            <Route path="/admin/attempts/:id" element={<TestAttemptView />} />
          </Route>
          
          {/* 404 Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Container>
      <Footer />
    </>
  );
}

export default App;