import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Button, Alert, Form, Card, ProgressBar } from 'react-bootstrap';
import axios from 'axios';
import moment from 'moment';

// Components for different question types
import MCQQuestion from '../components/questions/MCQQuestion';
import IntegerQuestion from '../components/questions/IntegerQuestion';
import MultipleCorrectQuestion from '../components/questions/MultipleCorrectQuestion';

const TakeTest = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [testAttempt, setTestAttempt] = useState(null);
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  
  // Fetch test attempt and questions
  useEffect(() => {
    const fetchTestAttempt = async () => {
      try {
        const res = await axios.get(`/api/attempts/${attemptId}/questions`);
        setTestAttempt(res.data.attempt);
        setTest(res.data.test);
        setQuestions(res.data.questions);
        
        // Initialize answers object
        const initialAnswers = {};
        res.data.questions.forEach(q => {
          initialAnswers[q._id] = q.questionType === 'mcq' ? null : 
                                  q.questionType === 'integer' ? '' : [];
        });
        setAnswers(initialAnswers);
        
        // Calculate time left
        const endTime = moment(res.data.attempt.endTime);
        const now = moment();
        const duration = moment.duration(endTime.diff(now));
        setTimeLeft(Math.max(0, duration.asSeconds()));
        
        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.msg || 'Failed to load test');
        setLoading(false);
      }
    };
    
    fetchTestAttempt();
  }, [attemptId]);
  
  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0 || !testAttempt) return;
    
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit(true); // Auto-submit when time expires
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [timeLeft, testAttempt]);
  
  // Format time left
  const formatTimeLeft = () => {
    const hours = Math.floor(timeLeft / 3600);
    const minutes = Math.floor((timeLeft % 3600) / 60);
    const seconds = Math.floor(timeLeft % 60);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };
  
  // Handle answer change
  const handleAnswerChange = (questionId, answer) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };
  
  // Handle marking question for review
  const toggleMarkForReview = (questionId) => {
    setMarkedForReview(prev => {
      if (prev.includes(questionId)) {
        return prev.filter(id => id !== questionId);
      } else {
        return [...prev, questionId];
      }
    });
  };
  
  // Navigate to next/previous question
  const navigateQuestion = (direction) => {
    if (direction === 'next' && currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else if (direction === 'prev' && currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };
  
  // Go to specific question
  const goToQuestion = (index) => {
    setCurrentQuestionIndex(index);
  };
  
  // Check if question is answered
  const isQuestionAnswered = (questionId) => {
    const answer = answers[questionId];
    if (answer === null || answer === '') return false;
    if (Array.isArray(answer) && answer.length === 0) return false;
    return true;
  };
  
  // Submit test
  const handleSubmit = useCallback(async (isAutoSubmit = false) => {
    if (submitting) return;
    
    if (!isAutoSubmit && !window.confirm('Are you sure you want to submit the test? You cannot change your answers after submission.')) {
      return;
    }
    
    setSubmitting(true);
    
    try {
      // Format answers for submission
      const formattedAnswers = Object.keys(answers).map(questionId => {
        const question = questions.find(q => q._id === questionId);
        return {
          questionId,
          answer: answers[questionId],
          questionType: question.questionType
        };
      });
      
      await axios.post(`/api/attempts/${attemptId}/submit`, { answers: formattedAnswers });
      navigate(`/results/${attemptId}`);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to submit test');
      setSubmitting(false);
    }
  }, [attemptId, answers, navigate, questions, submitting]);
  
  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <h3>Loading test...</h3>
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
  
  const currentQuestion = questions[currentQuestionIndex];
  
  return (
    <Container fluid>
      {/* Timer and Test Info */}
      <Row className="timer-container mb-4">
        <Col md={4}>
          <h4>{test.title}</h4>
        </Col>
        <Col md={4} className="text-center">
          <div className={`timer ${timeLeft < 300 ? 'danger' : timeLeft < 600 ? 'warning' : ''}`}>
            Time Left: {formatTimeLeft()}
          </div>
        </Col>
        <Col md={4} className="text-end">
          <Button 
            variant="danger" 
            onClick={() => handleSubmit()}
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Test'}
          </Button>
        </Col>
      </Row>
      
      <Row>
        {/* Question Navigation Panel */}
        <Col md={3}>
          <Card className="mb-4">
            <Card.Header>Question Navigation</Card.Header>
            <Card.Body>
              <div className="question-navigation">
                {questions.map((q, index) => (
                  <div 
                    key={q._id}
                    className={`question-nav-btn ${index === currentQuestionIndex ? 'current' : ''} 
                              ${isQuestionAnswered(q._id) ? 'answered' : ''} 
                              ${markedForReview.includes(q._id) ? 'marked' : ''}`}
                    onClick={() => goToQuestion(index)}
                  >
                    {index + 1}
                  </div>
                ))}
              </div>
              
              <div className="mt-3">
                <div className="d-flex align-items-center mb-2">
                  <div className="question-nav-btn answered me-2" style={{ width: '20px', height: '20px' }}></div>
                  <small>Answered</small>
                </div>
                <div className="d-flex align-items-center mb-2">
                  <div className="question-nav-btn marked me-2" style={{ width: '20px', height: '20px' }}></div>
                  <small>Marked for Review</small>
                </div>
                <div className="d-flex align-items-center">
                  <div className="question-nav-btn me-2" style={{ width: '20px', height: '20px' }}></div>
                  <small>Not Answered</small>
                </div>
              </div>
            </Card.Body>
          </Card>
          
          <Card>
            <Card.Header>Test Summary</Card.Header>
            <Card.Body>
              <p>Total Questions: {questions.length}</p>
              <p>Answered: {Object.keys(answers).filter(qId => isQuestionAnswered(qId)).length}</p>
              <p>Marked for Review: {markedForReview.length}</p>
              <p>Not Answered: {questions.length - Object.keys(answers).filter(qId => isQuestionAnswered(qId)).length}</p>
              
              <ProgressBar className="mt-3">
                <ProgressBar 
                  variant="success" 
                  now={(Object.keys(answers).filter(qId => isQuestionAnswered(qId)).length / questions.length) * 100} 
                  key={1} 
                />
                <ProgressBar 
                  variant="warning" 
                  now={(markedForReview.length / questions.length) * 100} 
                  key={2} 
                />
              </ProgressBar>
            </Card.Body>
          </Card>
        </Col>
        
        {/* Question Display */}
        <Col md={9}>
          <Card className="question-container">
            <Card.Body>
              <div className="d-flex justify-content-between mb-3">
                <h5>Question {currentQuestionIndex + 1}</h5>
                <div>
                  <Button 
                    variant={markedForReview.includes(currentQuestion._id) ? 'warning' : 'outline-warning'}
                    size="sm"
                    onClick={() => toggleMarkForReview(currentQuestion._id)}
                    className="me-2"
                  >
                    {markedForReview.includes(currentQuestion._id) ? 'Unmark' : 'Mark'} for Review
                  </Button>
                </div>
              </div>
              
              {/* Render different question types */}
              {currentQuestion.questionType === 'mcq' && (
                <MCQQuestion 
                  question={currentQuestion} 
                  selectedOption={answers[currentQuestion._id]}
                  onAnswerChange={(answer) => handleAnswerChange(currentQuestion._id, answer)}
                />
              )}
              
              {currentQuestion.questionType === 'integer' && (
                <IntegerQuestion 
                  question={currentQuestion} 
                  answer={answers[currentQuestion._id]}
                  onAnswerChange={(answer) => handleAnswerChange(currentQuestion._id, answer)}
                />
              )}
              
              {currentQuestion.questionType === 'multiple_correct' && (
                <MultipleCorrectQuestion 
                  question={currentQuestion} 
                  selectedOptions={answers[currentQuestion._id]}
                  onAnswerChange={(answer) => handleAnswerChange(currentQuestion._id, answer)}
                />
              )}
              
              <div className="d-flex justify-content-between mt-4">
                <Button 
                  variant="secondary" 
                  onClick={() => navigateQuestion('prev')}
                  disabled={currentQuestionIndex === 0}
                >
                  Previous
                </Button>
                
                <Button 
                  variant="primary" 
                  onClick={() => navigateQuestion('next')}
                  disabled={currentQuestionIndex === questions.length - 1}
                >
                  Next
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default TakeTest;