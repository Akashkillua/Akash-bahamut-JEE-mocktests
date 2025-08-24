import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Alert, Badge } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import moment from 'moment';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [tests, setTests] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch available tests
        const testsRes = await axios.get('/api/tests');
        setTests(testsRes.data);
        
        // Fetch user's test attempts
        const attemptsRes = await axios.get('/api/attempts/student');
        setAttempts(attemptsRes.data);
        
        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.msg || 'Failed to load dashboard data');
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, []);
  
  // Check if test is currently active
  const isTestActive = (test) => {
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
  
  // Get upcoming tests
  const getUpcomingTests = () => {
    return tests
      .filter(test => {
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
      })
      .sort((a, b) => {
        // Sort by the earliest upcoming schedule
        const now = moment();
        
        const aNextSchedule = a.scheduledFor
          .filter(schedule => moment(schedule.startTime).isAfter(now))
          .sort((x, y) => moment(x.startTime).diff(moment(y.startTime)))[0];
          
        const bNextSchedule = b.scheduledFor
          .filter(schedule => moment(schedule.startTime).isAfter(now))
          .sort((x, y) => moment(x.startTime).diff(moment(y.startTime)))[0];
          
        return moment(aNextSchedule.startTime).diff(moment(bNextSchedule.startTime));
      })
      .slice(0, 3); // Get only the next 3 upcoming tests
  };
  
  // Get active tests
  const getActiveTests = () => {
    return tests
      .filter(test => isTestActive(test))
      .slice(0, 3); // Get only 3 active tests
  };
  
  // Get recent attempts
  const getRecentAttempts = () => {
    return attempts
      .filter(attempt => attempt.status === 'completed')
      .sort((a, b) => moment(b.endTime).diff(moment(a.endTime)))
      .slice(0, 5); // Get only the 5 most recent attempts
  };
  
  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <h3>Loading dashboard...</h3>
      </Container>
    );
  }
  
  if (error) {
    return (
      <Container className="mt-5">
        <Alert variant="danger">{error}</Alert>
      </Container>
    );
  }
  
  const activeTests = getActiveTests();
  const upcomingTests = getUpcomingTests();
  const recentAttempts = getRecentAttempts();
  
  return (
    <Container className="dashboard-container">
      <h2 className="mb-4">Welcome, {user?.name}</h2>
      
      <Row>
        <Col md={8}>
          {/* Active Tests */}
          <Card className="dashboard-card mb-4">
            <Card.Header as="h5">
              <div className="d-flex justify-content-between align-items-center">
                <span>Active Tests</span>
                <Button variant="outline-primary" size="sm" as={Link} to="/tests">
                  View All Tests
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {activeTests.length === 0 ? (
                <Alert variant="info">No active tests available right now.</Alert>
              ) : (
                <Row>
                  {activeTests.map(test => (
                    <Col md={6} key={test._id} className="mb-3">
                      <Card>
                        <Card.Body>
                          <Card.Title>{test.title}</Card.Title>
                          <Badge bg="success" className="mb-2">Active Now</Badge>
                          <Card.Text className="text-truncate">{test.description}</Card.Text>
                          <div className="d-flex justify-content-between align-items-center">
                            <small>{test.duration} mins | {test.totalMarks} marks</small>
                            <Button 
                              variant="primary" 
                              size="sm" 
                              as={Link} 
                              to={`/tests/${test._id}`}
                            >
                              Take Test
                            </Button>
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              )}
            </Card.Body>
          </Card>
          
          {/* Upcoming Tests */}
          <Card className="dashboard-card mb-4">
            <Card.Header as="h5">Upcoming Tests</Card.Header>
            <Card.Body>
              {upcomingTests.length === 0 ? (
                <Alert variant="info">No upcoming tests scheduled.</Alert>
              ) : (
                <Row>
                  {upcomingTests.map(test => {
                    const now = moment();
                    const nextSchedule = test.scheduledFor
                      .filter(schedule => moment(schedule.startTime).isAfter(now))
                      .sort((a, b) => moment(a.startTime).diff(moment(b.startTime)))[0];
                    
                    return (
                      <Col md={6} key={test._id} className="mb-3">
                        <Card>
                          <Card.Body>
                            <Card.Title>{test.title}</Card.Title>
                            <Badge bg="warning" text="dark" className="mb-2">Upcoming</Badge>
                            <Card.Text className="text-truncate">{test.description}</Card.Text>
                            <div className="d-flex justify-content-between align-items-center">
                              <small>
                                Starts: {moment(nextSchedule.startTime).format('MMM Do, h:mm A')}
                              </small>
                              <Button 
                                variant="outline-primary" 
                                size="sm" 
                                as={Link} 
                                to={`/tests/${test._id}`}
                              >
                                View Details
                              </Button>
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                    );
                  })}
                </Row>
              )}
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={4}>
          {/* Recent Test Results */}
          <Card className="dashboard-card">
            <Card.Header as="h5">Recent Test Results</Card.Header>
            <Card.Body>
              {recentAttempts.length === 0 ? (
                <Alert variant="info">You haven't completed any tests yet.</Alert>
              ) : (
                <div>
                  {recentAttempts.map(attempt => (
                    <Card key={attempt._id} className="mb-2">
                      <Card.Body className="p-3">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <h6 className="mb-1">{attempt.test.title}</h6>
                            <small>{moment(attempt.endTime).format('MMM Do YYYY')}</small>
                          </div>
                          <div className="text-end">
                            <div>
                              <Badge 
                                bg={attempt.totalMarks >= attempt.test.passingMarks ? 'success' : 'danger'}
                              >
                                {attempt.totalMarks >= attempt.test.passingMarks ? 'PASSED' : 'FAILED'}
                              </Badge>
                            </div>
                            <small className="d-block mt-1">
                              {attempt.totalMarks} / {attempt.test.totalMarks}
                            </small>
                          </div>
                        </div>
                        <Button 
                          variant="link" 
                          size="sm" 
                          className="p-0 mt-2" 
                          onClick={() => navigate(`/results/${attempt._id}`)}
                        >
                          View Details
                        </Button>
                      </Card.Body>
                    </Card>
                  ))}
                  
                  <div className="text-center mt-3">
                    <Button 
                      variant="outline-secondary" 
                      size="sm" 
                      as={Link} 
                      to="/tests"
                    >
                      View All Tests
                    </Button>
                  </div>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Dashboard;