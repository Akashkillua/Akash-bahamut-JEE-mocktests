import React from 'react';
import { Form } from 'react-bootstrap';

const MultipleCorrectQuestion = ({ question, selectedOptions, onAnswerChange }) => {
  const handleOptionChange = (optionId) => {
    let updatedOptions;
    
    if (selectedOptions.includes(optionId)) {
      // Remove option if already selected
      updatedOptions = selectedOptions.filter(id => id !== optionId);
    } else {
      // Add option if not already selected
      updatedOptions = [...selectedOptions, optionId];
    }
    
    onAnswerChange(updatedOptions);
  };

  return (
    <div>
      {/* Question Text */}
      <div className="mb-3">
        <div dangerouslySetInnerHTML={{ __html: question.questionText }} />
        <div className="text-info mb-2">
          <small><strong>Note:</strong> This question has multiple correct answers. Select all that apply.</small>
        </div>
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
            className={`option-container ${selectedOptions.includes(option._id) ? 'selected' : ''}`}
            onClick={() => handleOptionChange(option._id)}
          >
            <Form.Check
              type="checkbox"
              id={`option-${option._id}`}
              label={<span dangerouslySetInnerHTML={{ __html: option.text }} />}
              checked={selectedOptions.includes(option._id)}
              onChange={() => handleOptionChange(option._id)}
            />
          </div>
        ))}
      </Form>
    </div>
  );
};

export default MultipleCorrectQuestion;