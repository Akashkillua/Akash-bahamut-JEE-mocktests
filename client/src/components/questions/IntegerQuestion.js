import React from 'react';
import { Form } from 'react-bootstrap';

const IntegerQuestion = ({ question, answer, onAnswerChange }) => {
  const handleAnswerChange = (e) => {
    const value = e.target.value;
    // Allow only integers and empty string
    if (value === '' || /^-?\d+$/.test(value)) {
      onAnswerChange(value);
    }
  };

  return (
    <div>
      {/* Question Text */}
      <div className="mb-3">
        <div dangerouslySetInnerHTML={{ __html: question.questionText }} />
        {question.questionImage && (
          <img 
            src={`/uploads/${question.questionImage}`} 
            alt="Question" 
            className="img-fluid mt-2" 
            style={{ maxHeight: '300px' }} 
          />
        )}
      </div>
      
      {/* Integer Input */}
      <Form>
        <Form.Group>
          <Form.Label>Enter your answer (integer only):</Form.Label>
          <Form.Control
            type="text"
            value={answer}
            onChange={handleAnswerChange}
            placeholder="Enter integer value"
            className="integer-input"
          />
          <Form.Text className="text-muted">
            Please enter only integer values (positive, negative, or zero).
          </Form.Text>
        </Form.Group>
      </Form>
    </div>
  );
};

export default IntegerQuestion;