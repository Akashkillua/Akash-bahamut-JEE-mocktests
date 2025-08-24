import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Badge, Button, Alert } from 'react-bootstrap';
import axios from 'axios';
import moment from 'moment';

const TestResult = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  
  useEffect(() => {
    const fetchResult = async () => {
      try {
        const res = await axios.get(`/api/attempts/${attemptId}/result`);
        setResult(res.data);
        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.msg || 'Failed to load test result');
        setLoading(false);
      }
    };
    
    fetchResult();
  }, [attemptId]);
  
  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <h3>Loading result...</h3>
      </Container>
    );
  }
  
  if (error) {
    return (
      <Container className="mt-5">
        <Alert variant="danger">{error}</Alert>
        <Button variant="primary" onClick={() => navigate('/')}>Back to Dashboard</Button>
      </Container>
    );
  }
  
  const { test, attempt, answers } = result;
  const isPassed = attempt.totalMarks >= test.passingMarks;
  
  return (
    <Container className="mt-4">
      <h2 className="mb-4">Test Result</h2>
      
      {/* Test Information */}
      <Card className="mb-4">
        <Card.Header as="h5">{test.title}</Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <p><strong>Description:</strong> {test.description}</p>
              <p><strong>Duration:</strong> {test.duration} minutes</p>
              <p><strong>Total Marks:</strong> {test.totalMarks}</p>
              <p><strong>Passing Marks:</strong> {test.passingMarks}</p>
            </Col>
            <Col md={6}>
              <p><strong>Attempt Date:</strong> {moment(attempt.startTime).format('MMMM Do YYYY, h:mm:ss a')}</p>
              <p><strong>Completion Time:</strong> {moment(attempt.endTime).format('MMMM Do YYYY, h:mm:ss a')}</p>
              <p><strong>Time Taken:</strong> {moment.duration(moment(attempt.endTime).diff(moment(attempt.startTime))).asMinutes().toFixed(2)} minutes</p>
              <p>
                <strong>Status:</strong>{' '}
                <Badge bg={isPassed ? 'success' : 'danger'}>
                  {isPassed ? 'PASSED' : 'FAILED'}
                </Badge>
              </p>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      
      {/* Result Summary */}
      <div className="result-summary mb-4">
        <div className="result-summary-item">
          <h3>{attempt.totalMarks}</h3>
          <p>Your Score</p>
        </div>
        <div className="result-summary-item">
          <h3>{test.totalMarks}</h3>
          <p>Total Marks</p>
        </div>
        <div className="result-summary-item">
          <h3>{((attempt.totalMarks / test.totalMarks) * 100).toFixed(2)}%</h3>
          <p>Percentage</p>
        </div>
        <div className="result-summary-item">
          <div className={`pass-indicator ${isPassed ? 'pass' : 'fail'}`}>
            {isPassed ? 'PASSED' : 'FAILED'}
          </div>
        </div>
      </div>
      
      {/* Question-wise Results */}
      <h4 className="mb-3">Question-wise Analysis</h4>
      {answers.map((answer, index) => (
        <Card key={answer.questionId} className="mb-3">
          <Card.Header className="d-flex justify-content-between align-items-center">
            <span>Question {index + 1}</span>
            <Badge bg={answer.isCorrect ? 'success' : 'danger'}>
              {answer.isCorrect ? 'Correct' : 'Incorrect'}
            </Badge>
          </Card.Header>
          <Card.Body>
            <div dangerouslySetInnerHTML={{ __html: answer.question.questionText }} />
            
            {answer.question.questionImage && (
              <img 
                src={`/uploads/${answer.question.questionImage}`} 
                alt="Question" 
                className="img-fluid mt-2 mb-3" 
                style={{ maxHeight: '200px' }} 
              />
            )}
            
            {answer.question.questionType === 'mcq' && (
              <div className="mt-3">
                <p><strong>Your Answer:</strong></p>
                {answer.question.options.map(option => (
                  <div 
                    key={option._id} 
                    className={`option-container ${answer.answer === option._id ? 'selected' : ''} 
                                ${answer.isCorrect && answer.answer === option._id ? 'correct' : ''}
                                ${!answer.isCorrect && answer.answer === option._id ? 'incorrect' : ''}
                                ${!answer.isCorrect && option._id === answer.question.correctOptions[0] ? 'correct' : ''}`}
                  >
                    <span dangerouslySetInnerHTML={{ __html: option.text }} />
                    {answer.isCorrect && answer.answer === option._id && (
                      <Badge bg="success" className="ms-2">Your Answer (Correct)</Badge>
                    )}
                    {!answer.isCorrect && answer.answer === option._id && (
                      <Badge bg="danger" className="ms-2">Your Answer (Incorrect)</Badge>
                    )}
                    {!answer.isCorrect && option._id === answer.question.correctOptions[0] && (
                      <Badge bg="success" className="ms-2">Correct Answer</Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            {answer.question.questionType === 'integer' && (
              <div className="mt-3">
                <p><strong>Your Answer:</strong> {answer.answer || 'Not answered'}</p>
                <p><strong>Correct Answer:</strong> {answer.question.correctInteger}</p>
              </div>
            )}
            
            {answer.question.questionType === 'multiple_correct' && (
              <div className="mt-3">
                <p><strong>Your Answer:</strong></p>
                {answer.question.options.map(option => {
                  const isSelected = Array.isArray(answer.answer) && answer.answer.includes(option._id);
                  const isCorrect = answer.question.correctOptions.includes(option._id);
                  
                  return (
                    <div 
                      key={option._id} 
                      className={`option-container 
                                  ${isSelected ? 'selected' : ''} 
                                  ${isSelected && isCorrect ? 'correct' : ''}
                                  ${isSelected && !isCorrect ? 'incorrect' : ''}
                                  ${!isSelected && isCorrect ? 'correct' : ''}`}
                    >
                      <span dangerouslySetInnerHTML={{ __html: option.text }} />
                      {isSelected && isCorrect && (
                        <Badge bg="success" className="ms-2">Your Answer (Correct)</Badge>
                      )}
                      {isSelected && !isCorrect && (
                        <Badge bg="danger" className="ms-2">Your Answer (Incorrect)</Badge>
                      )}
                      {!isSelected && isCorrect && (
                        <Badge bg="success" className="ms-2">Correct Answer</Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            
            {answer.question.explanation && (
              <div className="mt-3">
                <h6>Explanation:</h6>
                <div dangerouslySetInnerHTML={{ __html: answer.question.explanation }} />
              </div>
            )}
            
            <div className="mt-2">
              <p>
                <strong>Marks:</strong> {answer.marksObtained} / {answer.question.marks}
                {answer.question.negativeMarks > 0 && !answer.isCorrect && answer.answer && (
                  <span className="text-danger ms-2">
                    (Negative marking: -{answer.question.negativeMarks})
                  </span>
                )}
              </p>
            </div>
          </Card.Body>
        </Card>
      ))}
      
      <div className="d-flex justify-content-between mt-4 mb-5">
        <Button variant="secondary" onClick={() => navigate('/')}>Back to Dashboard</Button>
        <Button variant="primary" onClick={() => navigate('/tests')}>View Available Tests</Button>
      </div>
    </Container>
  );
};

export default TestResult;