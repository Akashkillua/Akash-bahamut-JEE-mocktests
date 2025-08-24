import React from 'react';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NotFound = () => {
  const { user } = useAuth();
  
  return (
    <Container className="text-center mt-5">
      <Row className="justify-content-center">
        <Col md={6}>
          <h1 className="display-1">404</h1>
          <h2 className="mb-4">Page Not Found</h2>
          <p className="lead mb-4">
            The page you are looking for doesn't exist or has been moved.
          </p>
          
          {user ? (
            <Button 
              as={Link} 
              to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} 
              variant="primary"
              size="lg"
            >
              Go to Dashboard
            </Button>
          ) : (
            <Button 
              as={Link} 
              to="/login" 
              variant="primary"
              size="lg"
            >
              Go to Login
            </Button>
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default NotFound;