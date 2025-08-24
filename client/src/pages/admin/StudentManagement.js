import React, { useState, useEffect } from 'react';
import { Container, Form, Button, Card, Row, Col, Alert, Table, Badge } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import moment from 'moment';

const StudentManagement = () => {
  const { id } = useParams(); // If id exists, we're editing an existing student
  const navigate = useNavigate();
  
  // Student state
  const [student, setStudent] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    active: true
  });
  
  // UI state
  const [loading, setLoading] = useState(id ? true : false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // Student attempts
  const [attempts, setAttempts] = useState([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);
  
  useEffect(() => {
    // If id exists, fetch student data
    if (id) {
      fetchStudent();
      fetchStudentAttempts();
    }
  }, [id]);
  
  const fetchStudent = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/users/${id}`);
      
      // Remove password from the response
      const { password, ...studentData } = res.data;
      
      setStudent(studentData);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to load student data');
      setLoading(false);
    }
  };
  
  const fetchStudentAttempts = async () => {
    try {
      setLoadingAttempts(true);
      const res = await axios.get(`/api/attempts/student/${id}`);
      setAttempts(res.data);
      setLoadingAttempts(false);
    } catch (err) {
      console.error('Failed to load student attempts:', err);
      setLoadingAttempts(false);
    }
  };
  
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setStudent({
      ...student,
      [name]: type === 'checkbox' ? checked : value
    });
  };
  
  const saveStudent = async () => {
    // Validate student
    if (!student.name) {
      setError('Student name is required');
      return;
    }
    
    if (!student.email) {
      setError('Email is required');
      return;
    }
    
    if (!id && !student.password) {
      setError('Password is required for new students');
      return;
    }
    
    try {
      setSaving(true);
      
      if (id) {
        // Update existing student
        await axios.put(`/api/users/${id}`, student);
      } else {
        // Create new student
        const res = await axios.post('/api/users', student);
        navigate(`/admin/students/${res.data._id}`);
      }
      
      setSuccess(id ? 'Student updated successfully' : 'Student created successfully');
      setSaving(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to save student');
      setSaving(false);
    }
  };
  
  const resetPassword = async () => {
    if (!id) return;
    
    if (!window.confirm('Are you sure you want to reset this student\'s password?')) {
      return;
    }
    
    try {
      setSaving(true);
      await axios.post(`/api/users/${id}/reset-password`);
      setSuccess('Password reset email sent to student');
      setSaving(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to reset password');
      setSaving(false);
    }
  };
  
  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <h3>Loading student data...</h3>
      </Container>
    );
  }
  
  return (
    <Container className="student-management-container my-4">
      <h2>{id ? 'Edit Student' : 'Add New Student'}</h2>
      
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}
      
      <Card className="mb-4">
        <Card.Body>
          <Form>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Full Name</Form.Label>
                  <Form.Control
                    type="text"
                    name="name"
                    value={student.name}
                    onChange={handleInputChange}
                    placeholder="Enter student's full name"
                    required
                  />
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    value={student.email}
                    onChange={handleInputChange}
                    placeholder="Enter student's email"
                    required
                  />
                </Form.Group>
              </Col>
            </Row>
            
            {!id && (
              <Form.Group className="mb-3">
                <Form.Label>Password</Form.Label>
                <Form.Control
                  type="password"
                  name="password"
                  value={student.password}
                  onChange={handleInputChange}
                  placeholder="Enter password for new student"
                  required={!id}
                />
              </Form.Group>
            )}
            
            <Form.Group className="mb-3">
              <Form.Check
                type="checkbox"
                name="active"
                label="Active (Student can login and take tests)"
                checked={student.active}
                onChange={handleInputChange}
              />
            </Form.Group>
            
            <div className="d-flex justify-content-between">
              <Button
                variant="secondary"
                onClick={() => navigate('/admin/dashboard')}
              >
                Cancel
              </Button>
              
              <div>
                {id && (
                  <Button
                    variant="warning"
                    onClick={resetPassword}
                    disabled={saving}
                    className="me-2"
                  >
                    Reset Password
                  </Button>
                )}
                
                <Button
                  variant="success"
                  onClick={saveStudent}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : (id ? 'Update Student' : 'Add Student')}
                </Button>
              </div>
            </div>
          </Form>
        </Card.Body>
      </Card>
      
      {id && (
        <Card>
          <Card.Header as="h5">Test Attempts</Card.Header>
          <Card.Body>
            {loadingAttempts ? (
              <div className="text-center">
                <p>Loading attempts...</p>
              </div>
            ) : attempts.length === 0 ? (
              <Alert variant="info">This student hasn't attempted any tests yet.</Alert>
            ) : (
              <Table responsive hover>
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Score</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map(attempt => (
                    <tr key={attempt._id}>
                      <td>{attempt.test.title}</td>
                      <td>{moment(attempt.startTime).format('MMM Do YYYY, h:mm a')}</td>
                      <td>
                        <Badge bg={
                          attempt.status === 'completed' ? 'success' : 
                          attempt.status === 'in_progress' ? 'warning' : 'secondary'
                        }>
                          {attempt.status === 'completed' ? 'Completed' : 
                           attempt.status === 'in_progress' ? 'In Progress' : 'Not Started'}
                        </Badge>
                      </td>
                      <td>
                        {attempt.status === 'completed' ? (
                          <span>
                            {attempt.totalMarks} / {attempt.test.totalMarks}
                            {' '}
                            <Badge 
                              bg={attempt.totalMarks >= attempt.test.passingMarks ? 'success' : 'danger'}
                            >
                              {attempt.totalMarks >= attempt.test.passingMarks ? 'PASSED' : 'FAILED'}
                            </Badge>
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        <Button 
                          variant="outline-primary" 
                          size="sm" 
                          onClick={() => navigate(`/admin/attempts/${attempt._id}`)}
                        >
                          View Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default StudentManagement;