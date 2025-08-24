import React, { useState, useEffect } from 'react';
import { Container, Card, Row, Col, Badge, Alert, Button, Table } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import moment from 'moment';

const TestAttemptView = () => {
  const { id } = useParams(); // Attempt ID
  const navigate = useNavigate();
  
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    fetchAttemptDetails();
  }, [id]);
  
  const fetchAttemptDetails = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/attempts/${id}/admin`);
      setAttempt(res.data);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to load attempt details');
      setLoading(false);
    }
  };
  
  const getQuestionStatus = (question, answer) => {
    if (!answer) return 'unanswered';
    
    switch (question.questionType) {
      case 'mcq':
        return answer.selectedOption === question.correctAnswer ? 'correct' : 'incorrect';
      
      case 'integer':
        return parseInt(answer.integerAnswer) === parseInt(question.correctAnswer) ? 'correct' : 'incorrect';
      
      case 'multipleCorrect':
        // Check if selected options match exactly with correct options
        const selectedSet = new Set(answer.selectedOptions);
        const correctSet = new Set(question.correctOptions);
        
        if (selectedSet.size !== correctSet.size) return 'incorrect';
        
        for (const option of selectedSet) {
          if (!correctSet.has(option)) return 'incorrect';
        }
        
        return 'correct';
      
      default:
        return 'unanswered';
    }
  };
  
  const calculateMarks = (question, answer) => {
    if (!answer) return 0;
    
    const status = getQuestionStatus(question, answer);
    
    if (status === 'correct') {
      return question.marks;
    } else if (status === 'incorrect') {
      return -question.negativeMarks;
    } else {
      return 0;
    }
  };
  
  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <h3>Loading attempt details...</h3>
      </Container>
    );
  }
  
  if (error) {
    return (
      <Container className="mt-5">
        <Alert variant="danger">{error}</Alert>
        <Button 
          variant="secondary" 
          onClick={() => navigate('/admin/dashboard')}
        >
          Back to Dashboard
        </Button>
      </Container>
    );
  }
  
  if (!attempt) {
    return (
      <Container className="mt-5">
        <Alert variant="warning">Attempt not found</Alert>
        <Button 
          variant="secondary" 
          onClick={() => navigate('/admin/dashboard')}
        >
          Back to Dashboard
        </Button>
      </Container>
    );
  }
  
  return (
    <Container className="test-attempt-view-container my-4">
      <h2>Test Attempt Details</h2>
      
      <Card className="mb-4">
        <Card.Body>
          <Row>
            <Col md={6}>
              <h5>Student Information</h5>
              <p><strong>Name:</strong> {attempt.student.name}</p>
              <p><strong>Email:</strong> {attempt.student.email}</p>
            </Col>
            
            <Col md={6}>
              <h5>Test Information</h5>
              <p><strong>Test:</strong> {attempt.test.title}</p>
              <p>
                <strong>Status:</strong>{' '}
                <Badge bg={
                  attempt.status === 'completed' ? 'success' : 
                  attempt.status === 'in_progress' ? 'warning' : 'secondary'
                }>
                  {attempt.status === 'completed' ? 'Completed' : 
                   attempt.status === 'in_progress' ? 'In Progress' : 'Not Started'}
                </Badge>
              </p>
            </Col>
          </Row>
          
          <Row className="mt-3">
            <Col md={6}>
              <p><strong>Started:</strong> {moment(attempt.startTime).format('MMMM Do YYYY, h:mm:ss a')}</p>
              {attempt.endTime && (
                <p><strong>Ended:</strong> {moment(attempt.endTime).format('MMMM Do YYYY, h:mm:ss a')}</p>
              )}
            </Col>
            
            <Col md={6}>
              {attempt.status === 'completed' && (
                <>
                  <p>
                    <strong>Score:</strong> {attempt.totalMarks} / {attempt.test.totalMarks}
                    {' '}
                    <Badge 
                      bg={attempt.totalMarks >= attempt.test.passingMarks ? 'success' : 'danger'}
                    >
                      {attempt.totalMarks >= attempt.test.passingMarks ? 'PASSED' : 'FAILED'}
                    </Badge>
                  </p>
                  <p>
                    <strong>Time Taken:</strong>{' '}
                    {moment.duration(moment(attempt.endTime).diff(moment(attempt.startTime))).asMinutes().toFixed(0)} minutes
                  </p>
                </>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>
      
      <h4>Question Analysis</h4>
      
      {attempt.test.questions.map((question, index) => {
        const answer = attempt.answers.find(a => a.questionId === question._id);
        const status = getQuestionStatus(question, answer);
        const marks = calculateMarks(question, answer);
        
        return (
          <Card key={index} className="mb-3">
            <Card.Header className={`bg-${status === 'correct' ? 'success' : status === 'incorrect' ? 'danger' : 'light'} ${status === 'correct' || status === 'incorrect' ? 'text-white' : ''}`}>
              <div className="d-flex justify-content-between align-items-center">
                <span>Question {index + 1}</span>
                <div>
                  <Badge bg={question.questionType === 'mcq' ? 'primary' : question.questionType === 'integer' ? 'success' : 'warning'}>
                    {question.questionType === 'mcq' ? 'Multiple Choice' : 
                     question.questionType === 'integer' ? 'Integer Type' : 'Multiple Correct'}
                  </Badge>
                  {' '}
                  <Badge bg={status === 'correct' ? 'success' : status === 'incorrect' ? 'danger' : 'secondary'}>
                    {status === 'correct' ? `+${question.marks}` : 
                     status === 'incorrect' ? `-${question.negativeMarks}` : 'Not Attempted'}
                  </Badge>
                </div>
              </div>
            </Card.Header>
            
            <Card.Body>
              <p>{question.questionText}</p>
              
              {(question.questionType === 'mcq' || question.questionType === 'multipleCorrect') && (
                <div className="options-list">
                  {question.options.map((option, optIndex) => {
                    let optionClass = '';
                    
                    if (question.questionType === 'mcq') {
                      if (question.correctAnswer === optIndex.toString()) {
                        optionClass = 'correct-option';
                      } else if (answer && answer.selectedOption === optIndex.toString()) {
                        optionClass = 'incorrect-option';
                      }
                    } else { // multipleCorrect
                      if (question.correctOptions.includes(optIndex)) {
                        optionClass = 'correct-option';
                      } else if (answer && answer.selectedOptions && answer.selectedOptions.includes(optIndex)) {
                        optionClass = 'incorrect-option';
                      }
                    }
                    
                    return (
                      <div key={optIndex} className={`option ${optionClass}`}>
                        <span className="option-marker">
                          {String.fromCharCode(65 + optIndex)}
                        </span>
                        <span>{option}</span>
                        
                        {question.questionType === 'mcq' && answer && answer.selectedOption === optIndex.toString() && (
                          <Badge bg="info" className="ms-2">Selected</Badge>
                        )}
                        
                        {question.questionType === 'multipleCorrect' && answer && 
                         answer.selectedOptions && answer.selectedOptions.includes(optIndex) && (
                          <Badge bg="info" className="ms-2">Selected</Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              
              {question.questionType === 'integer' && (
                <div className="integer-answer">
                  <p>
                    <strong>Correct Answer:</strong> {question.correctAnswer}
                  </p>
                  <p>
                    <strong>Student's Answer:</strong>{' '}
                    {answer && answer.integerAnswer !== undefined ? (
                      <span className={status === 'correct' ? 'text-success' : 'text-danger'}>
                        {answer.integerAnswer}
                      </span>
                    ) : (
                      <span className="text-muted">Not answered</span>
                    )}
                  </p>
                </div>
              )}
              
              {question.explanation && (
                <div className="explanation mt-3">
                  <h6>Explanation:</h6>
                  <p>{question.explanation}</p>
                </div>
              )}
            </Card.Body>
          </Card>
        );
      })}
      
      <div className="d-flex justify-content-between mt-4">
        <Button 
          variant="secondary" 
          onClick={() => navigate('/admin/dashboard')}
        >
          Back to Dashboard
        </Button>
        
        <Button 
          variant="primary" 
          onClick={() => navigate(`/admin/students/${attempt.student._id}`)}
        >
          View Student Profile
        </Button>
      </div>
    </Container>
  );
};

export default TestAttemptView;