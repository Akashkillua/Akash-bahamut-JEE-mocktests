import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Alert, Badge } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import axios from 'axios';
import moment from 'moment';

const TestList = () => {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const fetchTests = async () => {
      try {
        const res = await axios.get('/api/tests');
        setTests(res.data);
        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.msg || 'Failed to load tests');
        setLoading(false);
      }
    };
    
    fetchTests();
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
  
  // Check if test is upcoming
  const isTestUpcoming = (test) => {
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
  const getNextScheduledTime = (test) => {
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
  const getCurrentSchedule = (test) => {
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
  
  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <h3>Loading tests...</h3>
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
  
  // Filter tests into active, upcoming, and past
  const activeTests = tests.filter(test => isTestActive(test));
  const upcomingTests = tests.filter(test => isTestUpcoming(test));
  const pastTests = tests.filter(test => !isTestActive(test) && !isTestUpcoming(test) && test.active);
  
  return (
    <Container className="mt-4">
      <h2 className="mb-4">Available Tests</h2>
      
      {/* Active Tests */}
      <h3 className="mb-3">Active Tests</h3>
      {activeTests.length === 0 ? (
        <Alert variant="info">No active tests available right now.</Alert>
      ) : (
        <Row>
          {activeTests.map(test => {
            const currentSchedule = getCurrentSchedule(test);
            
            return (
              <Col md={6} lg={4} key={test._id} className="mb-4">
                <Card className="test-card h-100">
                  <Card.Body>
                    <Card.Title>{test.title}</Card.Title>
                    <Badge bg="success" className="mb-2">Active Now</Badge>
                    <Card.Text>{test.description}</Card.Text>
                    <ul className="list-unstyled">
                      <li><strong>Duration:</strong> {test.duration} minutes</li>
                      <li><strong>Total Marks:</strong> {test.totalMarks}</li>
                      <li><strong>Passing Marks:</strong> {test.passingMarks}</li>
                      {currentSchedule && (
                        <li>
                          <strong>Ends at:</strong> {moment(currentSchedule.endTime).format('MMM Do, h:mm A')}
                        </li>
                      )}
                    </ul>
                  </Card.Body>
                  <Card.Footer>
                    <Link to={`/tests/${test._id}`}>
                      <Button variant="primary" className="w-100">View Details</Button>
                    </Link>
                  </Card.Footer>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
      
      {/* Upcoming Tests */}
      <h3 className="mb-3 mt-5">Upcoming Tests</h3>
      {upcomingTests.length === 0 ? (
        <Alert variant="info">No upcoming tests scheduled.</Alert>
      ) : (
        <Row>
          {upcomingTests.map(test => {
            const nextSchedule = getNextScheduledTime(test);
            
            return (
              <Col md={6} lg={4} key={test._id} className="mb-4">
                <Card className="test-card h-100">
                  <Card.Body>
                    <Card.Title>{test.title}</Card.Title>
                    <Badge bg="warning" text="dark" className="mb-2">Upcoming</Badge>
                    <Card.Text>{test.description}</Card.Text>
                    <ul className="list-unstyled">
                      <li><strong>Duration:</strong> {test.duration} minutes</li>
                      <li><strong>Total Marks:</strong> {test.totalMarks}</li>
                      <li><strong>Passing Marks:</strong> {test.passingMarks}</li>
                      {nextSchedule && (
                        <li>
                          <strong>Starts at:</strong> {moment(nextSchedule.startTime).format('MMM Do, h:mm A')}
                        </li>
                      )}
                    </ul>
                  </Card.Body>
                  <Card.Footer>
                    <Link to={`/tests/${test._id}`}>
                      <Button variant="outline-primary" className="w-100">View Details</Button>
                    </Link>
                  </Card.Footer>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
      
      {/* Past Tests */}
      <h3 className="mb-3 mt-5">Past Tests</h3>
      {pastTests.length === 0 ? (
        <Alert variant="info">No past tests available.</Alert>
      ) : (
        <Row>
          {pastTests.map(test => (
            <Col md={6} lg={4} key={test._id} className="mb-4">
              <Card className="test-card h-100">
                <Card.Body>
                  <Card.Title>{test.title}</Card.Title>
                  <Badge bg="secondary" className="mb-2">Past</Badge>
                  <Card.Text>{test.description}</Card.Text>
                  <ul className="list-unstyled">
                    <li><strong>Duration:</strong> {test.duration} minutes</li>
                    <li><strong>Total Marks:</strong> {test.totalMarks}</li>
                    <li><strong>Passing Marks:</strong> {test.passingMarks}</li>
                  </ul>
                </Card.Body>
                <Card.Footer>
                  <Link to={`/tests/${test._id}`}>
                    <Button variant="outline-secondary" className="w-100">View Results</Button>
                  </Link>
                </Card.Footer>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </Container>
  );
};

export default TestList;