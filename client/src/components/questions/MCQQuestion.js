import React from 'react';
import { Form } from 'react-bootstrap';

const MCQQuestion = ({ question, selectedOption, onAnswerChange }) => {
  const handleOptionChange = (optionId) => {
    onAnswerChange(optionId);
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
      
      {/* Options */}
      <Form>
        {question.options.map((option) => (
          <div 
            key={option._id} 
            className={`option-container ${selectedOption === option._id ? 'selected' : ''}`}
            onClick={() => handleOptionChange(option._id)}
          >
            <Form.Check
              type="radio"
              id={`option-${option._id}`}
              label={<span dangerouslySetInnerHTML={{ __html: option.text }} />}
              name={`question-${question._id}`}
              checked={selectedOption === option._id}
              onChange={() => handleOptionChange(option._id)}
            />
          </div>
        ))}
      </Form>
    </div>
  );
};

export default MCQQuestion;