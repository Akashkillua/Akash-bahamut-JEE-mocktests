import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Button, Alert, Badge } from 'react-bootstrap';
import axios from 'axios';
import moment from 'moment';

const TestDetails = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  
  const [test, setTest] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [startingTest, setStartingTest] = useState(false);
  
  useEffect(() => {
    const fetchTestDetails = async () => {
      try {
        // Fetch test details
        const testRes = await axios.get(`/api/tests/${testId}`);
        setTest(testRes.data);
        
        // Fetch user's attempts for this test
        const attemptsRes = await axios.get('/api/attempts/student');
        const testAttempts = attemptsRes.data.filter(attempt => attempt.test._id === testId);
        setAttempts(testAttempts);
        
        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.msg || 'Failed to load test details');
        setLoading(false);
      }
    };
    
    fetchTestDetails();
  }, [testId]);
  
  // Check if test is currently active
  const isTestActive = () => {
    if (!test) return false;
    
    const now = moment();
    
    // Check if test is active
    if (!test.active) return false;
    
    // Check if test has scheduled times
    if (test.scheduledFor && test.scheduledFor.length > 0) {
      // Check if current time falls within any scheduled window
      return test.scheduledFor.some(schedule => {
        const startTime = moment(schedule.startTime);
        const endTime = moment(schedule.endTime);
        return now.isAfter(startTime) && now.isBefore(endTime);
      });
    }
    
    // If no scheduled times, test is always available if active
    return true;
  };
  
  // Check if test is upcoming
  const isTestUpcoming = () => {
    if (!test) return false;
    
    const now = moment();
    
    // Check if test is active
    if (!test.active) return false;
    
    // Check if test has scheduled times
    if (test.scheduledFor && test.scheduledFor.length > 0) {
      // Check if any scheduled time is in the future
      return test.scheduledFor.some(schedule => {
        const startTime = moment(schedule.startTime);
        return now.isBefore(startTime);
      });
    }
    
    return false;
  };
  
  // Get next scheduled time for a test
  const getNextScheduledTime = () => {
    if (!test) return null;
    
    const now = moment();
    
    if (test.scheduledFor && test.scheduledFor.length > 0) {
      // Find the next upcoming scheduled time
      const upcomingSchedules = test.scheduledFor
        .filter(schedule => moment(schedule.startTime).isAfter(now))
        .sort((a, b) => moment(a.startTime).diff(moment(b.startTime)));
      
      if (upcomingSchedules.length > 0) {
        return upcomingSchedules[0];
      }
    }
    
    return null;
  };
  
  // Get current active schedule
  const getCurrentSchedule = () => {
    if (!test) return null;
    
    const now = moment();
    
    if (test.scheduledFor && test.scheduledFor.length > 0) {
      // Find the current active schedule
      return test.scheduledFor.find(schedule => {
        const startTime = moment(schedule.startTime);
        const endTime = moment(schedule.endTime);
        return now.isAfter(startTime) && now.isBefore(endTime);
      });
    }
    
    return null;
  };
  
  // Check if user has a completed attempt
  const hasCompletedAttempt = () => {
    return attempts.some(attempt => attempt.status === 'completed');
  };
  
  // Check if user has an in-progress attempt
  const getInProgressAttempt = () => {
    return attempts.find(attempt => attempt.status === 'in_progress');
  };
  
  // Start a new test attempt
  const startTest = async () => {
    try {
      setStartingTest(true);
      const res = await axios.post(`/api/attempts/start/${testId}`);
      navigate(`/take-test/${res.data._id}`);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to start test');
      setStartingTest(false);
    }
  };
  
  // Continue an in-progress attempt
  const continueTest = (attemptId) => {
    navigate(`/take-test/${attemptId}`);
  };
  
  // View result of a completed attempt
  const viewResult = (attemptId) => {
    navigate(`/results/${attemptId}`);
  };
  
  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <h3>Loading test details...</h3>
      </Container>
    );
  }
  
  if (error) {
    return (
      <Container className="mt-5">
        <Alert variant="danger">{error}</Alert>
        <Button variant="primary" onClick={() => navigate('/tests')}>Back to Tests</Button>
      </Container>
    );
  }
  
  const active = isTestActive();
  const upcoming = isTestUpcoming();
  const inProgressAttempt = getInProgressAttempt();
  const completedAttempts = attempts.filter(attempt => attempt.status === 'completed');
  const currentSchedule = getCurrentSchedule();
  const nextSchedule = getNextScheduledTime();
  
  return (
    <Container className="mt-4">
      <Button variant="outline-secondary" className="mb-3" onClick={() => navigate('/tests')}>
        &larr; Back to Tests
      </Button>
      
      <Card className="test-info mb-4">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-start mb-3">
            <h2>{test.title}</h2>
            {active && <Badge bg="success">Active Now</Badge>}
            {upcoming && <Badge bg="warning" text="dark">Upcoming</Badge>}
            {!active && !upcoming && <Badge bg="secondary">Past</Badge>}
          </div>
          
          <p>{test.description}</p>
          
          <Row className="mt-4">
            <Col md={6}>
              <h5>Test Details</h5>
              <ul className="list-unstyled">
                <li><strong>Duration:</strong> {test.duration} minutes</li>
                <li><strong>Total Marks:</strong> {test.totalMarks}</li>
                <li><strong>Passing Marks:</strong> {test.passingMarks}</li>
              </ul>
            </Col>
            
            <Col md={6}>
              <h5>Schedule</h5>
              {test.scheduledFor && test.scheduledFor.length > 0 ? (
                <ul className="list-unstyled">
                  {currentSchedule && (
                    <li>
                      <strong>Current Window:</strong> {moment(currentSchedule.startTime).format('MMM Do, h:mm A')} - {moment(currentSchedule.endTime).format('MMM Do, h:mm A')}
                    </li>
                  )}
                  {nextSchedule && (
                    <li>
                      <strong>Next Window:</strong> {moment(nextSchedule.startTime).format('MMM Do, h:mm A')} - {moment(nextSchedule.endTime).format('MMM Do, h:mm A')}
                    </li>
                  )}
                </ul>
              ) : (
                <p>This test is available anytime.</p>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>
      
      {/* Test Actions */}
      <Card className="mb-4">
        <Card.Header as="h5">Test Actions</Card.Header>
        <Card.Body>
          {inProgressAttempt ? (
            <div>
              <Alert variant="info">
                You have an in-progress attempt for this test. You can continue where you left off.
              </Alert>
              <Button 
                variant="primary" 
                onClick={() => continueTest(inProgressAttempt._id)}
              >
                Continue Test
              </Button>
            </div>
          ) : active ? (
            <div>
              {hasCompletedAttempt() && (
                <Alert variant="warning" className="mb-3">
                  You have already completed this test. Starting a new attempt will require admin approval.
                </Alert>
              )}
              <Button 
                variant="primary" 
                onClick={startTest} 
                disabled={startingTest}
              >
                {startingTest ? 'Starting Test...' : 'Start Test'}
              </Button>
            </div>
          ) : upcoming ? (
            <Alert variant="info">
              This test is not yet available. Please check back during the scheduled time.
            </Alert>
          ) : (
            <Alert variant="secondary">
              This test is no longer available for taking.
            </Alert>
          )}
        </Card.Body>
      </Card>
      
      {/* Previous Attempts */}
      {completedAttempts.length > 0 && (
        <Card>
          <Card.Header as="h5">Previous Attempts</Card.Header>
          <Card.Body>
            <Row>
              {completedAttempts.map(attempt => (
                <Col md={6} key={attempt._id} className="mb-3">
                  <Card>
                    <Card.Body>
                      <h6>Attempt on {moment(attempt.startTime).format('MMM Do YYYY, h:mm A')}</h6>
                      <p><strong>Score:</strong> {attempt.totalMarks} / {test.totalMarks}</p>
                      <p>
                        <strong>Status:</strong>{' '}
                        <Badge bg={attempt.totalMarks >= test.passingMarks ? 'success' : 'danger'}>
                          {attempt.totalMarks >= test.passingMarks ? 'PASSED' : 'FAILED'}
                        </Badge>
                      </p>
                      <Button 
                        variant="outline-primary" 
                        size="sm" 
                        onClick={() => viewResult(attempt._id)}
                      >
                        View Result
                      </Button>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default TestDetails;