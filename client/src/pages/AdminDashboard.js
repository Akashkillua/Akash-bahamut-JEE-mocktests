import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Alert, Badge, Tabs, Tab } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import axios from 'axios';
import moment from 'moment';
import { useAuth } from '../context/AuthContext';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  
  const [tests, setTests] = useState([]);
  const [users, setUsers] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [stats, setStats] = useState({
    totalTests: 0,
    totalStudents: 0,
    totalAttempts: 0,
    averageScore: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch all tests
        const testsRes = await axios.get('/api/tests/admin');
        setTests(testsRes.data);
        
        // Fetch all users (students)
        const usersRes = await axios.get('/api/users/students');
        setUsers(usersRes.data);
        
        // Fetch recent test attempts
        const attemptsRes = await axios.get('/api/attempts/admin/recent');
        setAttempts(attemptsRes.data);
        
        // Fetch dashboard statistics
        const statsRes = await axios.get('/api/admin/stats');
        setStats(statsRes.data);
        
        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.msg || 'Failed to load dashboard data');
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, []);
  
  // Get recent tests
  const getRecentTests = () => {
    return tests
      .sort((a, b) => moment(b.createdAt).diff(moment(a.createdAt)))
      .slice(0, 5); // Get only the 5 most recent tests
  };
  
  // Get recent attempts
  const getRecentAttempts = () => {
    return attempts
      .filter(attempt => attempt.status === 'completed')
      .sort((a, b) => moment(b.endTime).diff(moment(a.endTime)))
      .slice(0, 10); // Get only the 10 most recent attempts
  };
  
  // Get active tests
  const getActiveTests = () => {
    const now = moment();
    return tests.filter(test => {
      if (!test.active) return false;
      
      // If test has scheduled times
      if (test.scheduledFor && test.scheduledFor.length > 0) {
        return test.scheduledFor.some(schedule => {
          const startTime = moment(schedule.startTime);
          const endTime = moment(schedule.endTime);
          return now.isAfter(startTime) && now.isBefore(endTime);
        });
      }
      
      return test.active;
    });
  };
  
  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <h3>Loading admin dashboard...</h3>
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
  
  const recentTests = getRecentTests();
  const recentAttempts = getRecentAttempts();
  const activeTests = getActiveTests();
  
  return (
    <Container className="admin-dashboard-container">
      <h2 className="mb-4">Admin Dashboard</h2>
      
      <Tabs
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k)}
        className="mb-4"
      >
        <Tab eventKey="overview" title="Overview">
          {/* Stats Cards */}
          <Row className="mb-4">
            <Col md={3}>
              <Card className="text-center h-100">
                <Card.Body>
                  <h1>{stats.totalTests}</h1>
                  <Card.Title>Total Tests</Card.Title>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="text-center h-100">
                <Card.Body>
                  <h1>{stats.totalStudents}</h1>
                  <Card.Title>Total Students</Card.Title>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="text-center h-100">
                <Card.Body>
                  <h1>{stats.totalAttempts}</h1>
                  <Card.Title>Test Attempts</Card.Title>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="text-center h-100">
                <Card.Body>
                  <h1>{stats.averageScore.toFixed(1)}%</h1>
                  <Card.Title>Average Score</Card.Title>
                </Card.Body>
              </Card>
            </Col>
          </Row>
          
          <Row>
            <Col md={6}>
              {/* Active Tests */}
              <Card className="mb-4">
                <Card.Header as="h5">
                  <div className="d-flex justify-content-between align-items-center">
                    <span>Active Tests</span>
                    <Button variant="outline-primary" size="sm" as={Link} to="/admin/tests">
                      Manage Tests
                    </Button>
                  </div>
                </Card.Header>
                <Card.Body>
                  {activeTests.length === 0 ? (
                    <Alert variant="info">No active tests right now.</Alert>
                  ) : (
                    <Table responsive hover>
                      <thead>
                        <tr>
                          <th>Test Name</th>
                          <th>Duration</th>
                          <th>Marks</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeTests.map(test => (
                          <tr key={test._id}>
                            <td>{test.title}</td>
                            <td>{test.duration} mins</td>
                            <td>{test.totalMarks}</td>
                            <td>
                              <Button 
                                variant="outline-primary" 
                                size="sm" 
                                as={Link} 
                                to={`/admin/tests/${test._id}`}
                                className="me-2"
                              >
                                View
                              </Button>
                              <Button 
                                variant="outline-secondary" 
                                size="sm" 
                                as={Link} 
                                to={`/admin/tests/${test._id}/edit`}
                              >
                                Edit
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Card.Body>
              </Card>
              
              {/* Recent Tests */}
              <Card>
                <Card.Header as="h5">
                  <div className="d-flex justify-content-between align-items-center">
                    <span>Recent Tests</span>
                    <Button variant="outline-success" size="sm" as={Link} to="/admin/tests/create">
                      Create New Test
                    </Button>
                  </div>
                </Card.Header>
                <Card.Body>
                  {recentTests.length === 0 ? (
                    <Alert variant="info">No tests created yet.</Alert>
                  ) : (
                    <Table responsive hover>
                      <thead>
                        <tr>
                          <th>Test Name</th>
                          <th>Created</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentTests.map(test => (
                          <tr key={test._id}>
                            <td>{test.title}</td>
                            <td>{moment(test.createdAt).format('MMM Do YYYY')}</td>
                            <td>
                              <Badge bg={test.active ? 'success' : 'secondary'}>
                                {test.active ? 'Active' : 'Inactive'}
                              </Badge>
                            </td>
                            <td>
                              <Button 
                                variant="outline-primary" 
                                size="sm" 
                                as={Link} 
                                to={`/admin/tests/${test._id}`}
                                className="me-2"
                              >
                                View
                              </Button>
                              <Button 
                                variant="outline-secondary" 
                                size="sm" 
                                as={Link} 
                                to={`/admin/tests/${test._id}/edit`}
                              >
                                Edit
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Card.Body>
              </Card>
            </Col>
            
            <Col md={6}>
              {/* Recent Test Attempts */}
              <Card>
                <Card.Header as="h5">
                  <div className="d-flex justify-content-between align-items-center">
                    <span>Recent Test Attempts</span>
                    <Button variant="outline-primary" size="sm" as={Link} to="/admin/attempts">
                      View All Attempts
                    </Button>
                  </div>
                </Card.Header>
                <Card.Body>
                  {recentAttempts.length === 0 ? (
                    <Alert variant="info">No test attempts yet.</Alert>
                  ) : (
                    <Table responsive hover>
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Test</th>
                          <th>Score</th>
                          <th>Date</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentAttempts.map(attempt => (
                          <tr key={attempt._id}>
                            <td>{attempt.student.name}</td>
                            <td>{attempt.test.title}</td>
                            <td>
                              <Badge 
                                bg={attempt.totalMarks >= attempt.test.passingMarks ? 'success' : 'danger'}
                              >
                                {attempt.totalMarks} / {attempt.test.totalMarks}
                              </Badge>
                            </td>
                            <td>{moment(attempt.endTime).format('MMM Do YYYY')}</td>
                            <td>
                              <Button 
                                variant="outline-primary" 
                                size="sm" 
                                as={Link} 
                                to={`/admin/attempts/${attempt._id}`}
                              >
                                View
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Tab>
        
        <Tab eventKey="students" title="Students">
          <Card>
            <Card.Header as="h5">
              <div className="d-flex justify-content-between align-items-center">
                <span>Student Management</span>
                <Button variant="outline-success" size="sm" as={Link} to="/admin/students/create">
                  Add New Student
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {users.length === 0 ? (
                <Alert variant="info">No students registered yet.</Alert>
              ) : (
                <Table responsive hover>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Registered</th>
                      <th>Tests Taken</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user._id}>
                        <td>{user.name}</td>
                        <td>{user.email}</td>
                        <td>{moment(user.createdAt).format('MMM Do YYYY')}</td>
                        <td>{user.testsTaken || 0}</td>
                        <td>
                          <Button 
                            variant="outline-primary" 
                            size="sm" 
                            as={Link} 
                            to={`/admin/students/${user._id}`}
                            className="me-2"
                          >
                            View
                          </Button>
                          <Button 
                            variant="outline-secondary" 
                            size="sm" 
                            as={Link} 
                            to={`/admin/students/${user._id}/edit`}
                          >
                            Edit
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Tab>
        
        <Tab eventKey="tests" title="Tests">
          <Card>
            <Card.Header as="h5">
              <div className="d-flex justify-content-between align-items-center">
                <span>Test Management</span>
                <Button variant="outline-success" size="sm" as={Link} to="/admin/tests/create">
                  Create New Test
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {tests.length === 0 ? (
                <Alert variant="info">No tests created yet.</Alert>
              ) : (
                <Table responsive hover>
                  <thead>
                    <tr>
                      <th>Test Name</th>
                      <th>Created</th>
                      <th>Questions</th>
                      <th>Duration</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tests.map(test => (
                      <tr key={test._id}>
                        <td>{test.title}</td>
                        <td>{moment(test.createdAt).format('MMM Do YYYY')}</td>
                        <td>{test.questions?.length || 0}</td>
                        <td>{test.duration} mins</td>
                        <td>
                          <Badge bg={test.active ? 'success' : 'secondary'}>
                            {test.active ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td>
                          <Button 
                            variant="outline-primary" 
                            size="sm" 
                            as={Link} 
                            to={`/admin/tests/${test._id}`}
                            className="me-2"
                          >
                            View
                          </Button>
                          <Button 
                            variant="outline-secondary" 
                            size="sm" 
                            as={Link} 
                            to={`/admin/tests/${test._id}/edit`}
                            className="me-2"
                          >
                            Edit
                          </Button>
                          <Button 
                            variant="outline-danger" 
                            size="sm"
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this test?')) {
                                axios.delete(`/api/tests/${test._id}`)
                                  .then(() => {
                                    setTests(tests.filter(t => t._id !== test._id));
                                  })
                                  .catch(err => {
                                    alert(err.response?.data?.msg || 'Failed to delete test');
                                  });
                              }
                            }}
                          >
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Tab>
      </Tabs>
    </Container>
  );
};

export default AdminDashboard;