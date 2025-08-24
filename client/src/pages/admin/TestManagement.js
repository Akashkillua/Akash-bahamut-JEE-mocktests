import React, { useState, useEffect } from 'react';
import { Container, Form, Button, Card, Row, Col, Alert, Tabs, Tab, Table, Badge } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import moment from 'moment';

const TestManagement = () => {
  const { id } = useParams(); // If id exists, we're editing an existing test
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('details');
  
  // Test state
  const [test, setTest] = useState({
    title: '',
    description: '',
    duration: 180, // 3 hours default
    totalMarks: 100,
    passingMarks: 40,
    active: false,
    scheduledFor: [],
    questions: []
  });
  
  // UI state
  const [loading, setLoading] = useState(id ? true : false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // Schedule state
  const [newSchedule, setNewSchedule] = useState({
    startTime: '',
    endTime: ''
  });
  
  // Question state
  const [questionFile, setQuestionFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  // New question form
  const [newQuestion, setNewQuestion] = useState({
    questionText: '',
    questionType: 'mcq', // mcq, integer, multipleCorrect
    options: ['', '', '', ''],
    correctAnswer: '',
    correctOptions: [],
    marks: 4,
    negativeMarks: 1,
    explanation: ''
  });
  
  useEffect(() => {
    // If id exists, fetch test data
    if (id) {
      fetchTest();
    }
  }, [id]);
  
  const fetchTest = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/tests/${id}/admin`);
      setTest(res.data);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to load test data');
      setLoading(false);
    }
  };
  
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setTest({
      ...test,
      [name]: type === 'checkbox' ? checked : value
    });
  };
  
  const handleScheduleChange = (e) => {
    const { name, value } = e.target;
    setNewSchedule({
      ...newSchedule,
      [name]: value
    });
  };
  
  const addSchedule = () => {
    // Validate schedule
    if (!newSchedule.startTime || !newSchedule.endTime) {
      setError('Please provide both start and end times');
      return;
    }
    
    if (moment(newSchedule.endTime).isBefore(moment(newSchedule.startTime))) {
      setError('End time must be after start time');
      return;
    }
    
    setTest({
      ...test,
      scheduledFor: [...test.scheduledFor, newSchedule]
    });
    
    // Reset new schedule form
    setNewSchedule({
      startTime: '',
      endTime: ''
    });
    
    setError(null);
  };
  
  const removeSchedule = (index) => {
    const updatedSchedules = [...test.scheduledFor];
    updatedSchedules.splice(index, 1);
    
    setTest({
      ...test,
      scheduledFor: updatedSchedules
    });
  };
  
  const handleQuestionChange = (e) => {
    const { name, value } = e.target;
    setNewQuestion({
      ...newQuestion,
      [name]: value
    });
  };
  
  const handleOptionChange = (index, value) => {
    const updatedOptions = [...newQuestion.options];
    updatedOptions[index] = value;
    
    setNewQuestion({
      ...newQuestion,
      options: updatedOptions
    });
  };
  
  const handleCorrectOptionChange = (index) => {
    const updatedCorrectOptions = [...newQuestion.correctOptions];
    
    // Toggle the option
    if (updatedCorrectOptions.includes(index)) {
      // Remove if already selected
      const optionIndex = updatedCorrectOptions.indexOf(index);
      updatedCorrectOptions.splice(optionIndex, 1);
    } else {
      // Add if not selected
      updatedCorrectOptions.push(index);
    }
    
    setNewQuestion({
      ...newQuestion,
      correctOptions: updatedCorrectOptions
    });
  };
  
  const addQuestion = () => {
    // Validate question
    if (!newQuestion.questionText) {
      setError('Question text is required');
      return;
    }
    
    if (newQuestion.questionType === 'mcq' && !newQuestion.correctAnswer) {
      setError('Please select a correct answer for MCQ');
      return;
    }
    
    if (newQuestion.questionType === 'multipleCorrect' && newQuestion.correctOptions.length === 0) {
      setError('Please select at least one correct option');
      return;
    }
    
    if (newQuestion.questionType === 'integer' && !newQuestion.correctAnswer) {
      setError('Please provide a correct integer answer');
      return;
    }
    
    // Add question to test
    setTest({
      ...test,
      questions: [...test.questions, newQuestion]
    });
    
    // Reset new question form
    setNewQuestion({
      questionText: '',
      questionType: 'mcq',
      options: ['', '', '', ''],
      correctAnswer: '',
      correctOptions: [],
      marks: 4,
      negativeMarks: 1,
      explanation: ''
    });
    
    setError(null);
    setSuccess('Question added successfully');
    
    // Clear success message after 3 seconds
    setTimeout(() => {
      setSuccess(null);
    }, 3000);
  };
  
  const removeQuestion = (index) => {
    const updatedQuestions = [...test.questions];
    updatedQuestions.splice(index, 1);
    
    setTest({
      ...test,
      questions: updatedQuestions
    });
  };
  
  const handleFileChange = (e) => {
    setQuestionFile(e.target.files[0]);
  };
  
  const uploadQuestions = async () => {
    if (!questionFile) {
      setError('Please select a file to upload');
      return;
    }
    
    const formData = new FormData();
    formData.append('questions', questionFile);
    
    try {
      setSaving(true);
      
      const res = await axios.post(`/api/tests/${id}/questions/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });
      
      // Update test with new questions
      setTest({
        ...test,
        questions: res.data.questions
      });
      
      setSuccess('Questions uploaded successfully');
      setQuestionFile(null);
      setUploadProgress(0);
      setSaving(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to upload questions');
      setSaving(false);
      setUploadProgress(0);
    }
  };
  
  const saveTest = async () => {
    // Validate test
    if (!test.title) {
      setError('Test title is required');
      setActiveTab('details');
      return;
    }
    
    if (test.duration <= 0) {
      setError('Test duration must be greater than 0');
      setActiveTab('details');
      return;
    }
    
    if (test.totalMarks <= 0) {
      setError('Total marks must be greater than 0');
      setActiveTab('details');
      return;
    }
    
    if (test.passingMarks < 0 || test.passingMarks > test.totalMarks) {
      setError('Passing marks must be between 0 and total marks');
      setActiveTab('details');
      return;
    }
    
    try {
      setSaving(true);
      
      if (id) {
        // Update existing test
        await axios.put(`/api/tests/${id}`, test);
      } else {
        // Create new test
        const res = await axios.post('/api/tests', test);
        navigate(`/admin/tests/${res.data._id}`);
      }
      
      setSuccess(id ? 'Test updated successfully' : 'Test created successfully');
      setSaving(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to save test');
      setSaving(false);
    }
  };
  
  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <h3>Loading test data...</h3>
      </Container>
    );
  }
  
  return (
    <Container className="test-management-container my-4">
      <h2>{id ? 'Edit Test' : 'Create New Test'}</h2>
      
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}
      
      <Tabs
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k)}
        className="mb-4"
      >
        <Tab eventKey="details" title="Test Details">
          <Card>
            <Card.Body>
              <Form>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Test Title</Form.Label>
                      <Form.Control
                        type="text"
                        name="title"
                        value={test.title}
                        onChange={handleInputChange}
                        placeholder="Enter test title"
                        required
                      />
                    </Form.Group>
                  </Col>
                  
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Test Duration (minutes)</Form.Label>
                      <Form.Control
                        type="number"
                        name="duration"
                        value={test.duration}
                        onChange={handleInputChange}
                        min="1"
                        required
                      />
                    </Form.Group>
                  </Col>
                </Row>
                
                <Form.Group className="mb-3">
                  <Form.Label>Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    name="description"
                    value={test.description}
                    onChange={handleInputChange}
                    placeholder="Enter test description"
                    rows={3}
                  />
                </Form.Group>
                
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Total Marks</Form.Label>
                      <Form.Control
                        type="number"
                        name="totalMarks"
                        value={test.totalMarks}
                        onChange={handleInputChange}
                        min="1"
                        required
                      />
                    </Form.Group>
                  </Col>
                  
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Passing Marks</Form.Label>
                      <Form.Control
                        type="number"
                        name="passingMarks"
                        value={test.passingMarks}
                        onChange={handleInputChange}
                        min="0"
                        max={test.totalMarks}
                        required
                      />
                    </Form.Group>
                  </Col>
                </Row>
                
                <Form.Group className="mb-3">
                  <Form.Check
                    type="checkbox"
                    name="active"
                    label="Active (Make test available to students)"
                    checked={test.active}
                    onChange={handleInputChange}
                  />
                </Form.Group>
              </Form>
            </Card.Body>
          </Card>
        </Tab>
        
        <Tab eventKey="schedule" title="Test Schedule">
          <Card>
            <Card.Body>
              <h5>Current Schedules</h5>
              
              {test.scheduledFor.length === 0 ? (
                <Alert variant="info">
                  No schedules set. Add a schedule below or leave empty to make the test available anytime when active.
                </Alert>
              ) : (
                <Table responsive>
                  <thead>
                    <tr>
                      <th>Start Time</th>
                      <th>End Time</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {test.scheduledFor.map((schedule, index) => (
                      <tr key={index}>
                        <td>{moment(schedule.startTime).format('MMMM Do YYYY, h:mm a')}</td>
                        <td>{moment(schedule.endTime).format('MMMM Do YYYY, h:mm a')}</td>
                        <td>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => removeSchedule(index)}
                          >
                            Remove
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
              
              <h5 className="mt-4">Add New Schedule</h5>
              <Form>
                <Row>
                  <Col md={5}>
                    <Form.Group className="mb-3">
                      <Form.Label>Start Time</Form.Label>
                      <Form.Control
                        type="datetime-local"
                        name="startTime"
                        value={newSchedule.startTime}
                        onChange={handleScheduleChange}
                      />
                    </Form.Group>
                  </Col>
                  
                  <Col md={5}>
                    <Form.Group className="mb-3">
                      <Form.Label>End Time</Form.Label>
                      <Form.Control
                        type="datetime-local"
                        name="endTime"
                        value={newSchedule.endTime}
                        onChange={handleScheduleChange}
                      />
                    </Form.Group>
                  </Col>
                  
                  <Col md={2} className="d-flex align-items-end">
                    <Button
                      variant="primary"
                      className="mb-3 w-100"
                      onClick={addSchedule}
                    >
                      Add
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>
        </Tab>
        
        <Tab eventKey="questions" title="Questions">
          <Card>
            <Card.Body>
              <h5>Current Questions ({test.questions.length})</h5>
              
              {test.questions.length === 0 ? (
                <Alert variant="info">
                  No questions added yet. Add questions individually below or upload a question file.
                </Alert>
              ) : (
                <div className="question-list">
                  {test.questions.map((question, index) => (
                    <Card key={index} className="mb-3">
                      <Card.Body>
                        <div className="d-flex justify-content-between">
                          <h6>Question {index + 1}</h6>
                          <Badge bg={question.questionType === 'mcq' ? 'primary' : question.questionType === 'integer' ? 'success' : 'warning'}>
                            {question.questionType === 'mcq' ? 'Multiple Choice' : 
                             question.questionType === 'integer' ? 'Integer Type' : 'Multiple Correct'}
                          </Badge>
                        </div>
                        <p>{question.questionText}</p>
                        
                        {(question.questionType === 'mcq' || question.questionType === 'multipleCorrect') && (
                          <div className="options-list">
                            {question.options.map((option, optIndex) => (
                              <div key={optIndex} className="option">
                                <span className={`option-marker ${question.questionType === 'mcq' ? 
                                  (question.correctAnswer === optIndex.toString() ? 'correct' : '') : 
                                  (question.correctOptions.includes(optIndex) ? 'correct' : '')}`}>
                                  {String.fromCharCode(65 + optIndex)}
                                </span>
                                <span>{option}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        
                        {question.questionType === 'integer' && (
                          <p><strong>Correct Answer:</strong> {question.correctAnswer}</p>
                        )}
                        
                        <div className="d-flex justify-content-between mt-2">
                          <div>
                            <small className="text-muted">
                              Marks: +{question.marks} | Negative: -{question.negativeMarks}
                            </small>
                          </div>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => removeQuestion(index)}
                          >
                            Remove
                          </Button>
                        </div>
                      </Card.Body>
                    </Card>
                  ))}
                </div>
              )}
              
              <h5 className="mt-4">Upload Questions</h5>
              <Form.Group className="mb-3">
                <Form.Label>Upload Question File (CSV or JSON)</Form.Label>
                <Form.Control
                  type="file"
                  accept=".csv,.json"
                  onChange={handleFileChange}
                />
                <Form.Text className="text-muted">
                  Upload a CSV or JSON file with questions. Download a template <a href="/templates/questions_template.csv" download>here</a>.
                </Form.Text>
              </Form.Group>
              
              {uploadProgress > 0 && (
                <div className="progress mb-3">
                  <div 
                    className="progress-bar" 
                    role="progressbar" 
                    style={{ width: `${uploadProgress}%` }} 
                    aria-valuenow={uploadProgress} 
                    aria-valuemin="0" 
                    aria-valuemax="100"
                  >
                    {uploadProgress}%
                  </div>
                </div>
              )}
              
              <Button
                variant="primary"
                onClick={uploadQuestions}
                disabled={!questionFile || saving}
                className="mb-4"
              >
                {saving ? 'Uploading...' : 'Upload Questions'}
              </Button>
              
              <h5 className="mt-4">Add Individual Question</h5>
              <Form>
                <Form.Group className="mb-3">
                  <Form.Label>Question Type</Form.Label>
                  <Form.Select
                    name="questionType"
                    value={newQuestion.questionType}
                    onChange={handleQuestionChange}
                  >
                    <option value="mcq">Multiple Choice (Single Correct)</option>
                    <option value="multipleCorrect">Multiple Choice (Multiple Correct)</option>
                    <option value="integer">Integer Type</option>
                  </Form.Select>
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Question Text</Form.Label>
                  <Form.Control
                    as="textarea"
                    name="questionText"
                    value={newQuestion.questionText}
                    onChange={handleQuestionChange}
                    placeholder="Enter question text"
                    rows={3}
                    required
                  />
                </Form.Group>
                
                {(newQuestion.questionType === 'mcq' || newQuestion.questionType === 'multipleCorrect') && (
                  <div className="options-container">
                    <Form.Label>Options</Form.Label>
                    {newQuestion.options.map((option, index) => (
                      <Row key={index} className="mb-2">
                        <Col md={1} className="d-flex align-items-center justify-content-center">
                          {newQuestion.questionType === 'mcq' ? (
                            <Form.Check
                              type="radio"
                              name="correctAnswer"
                              value={index.toString()}
                              checked={newQuestion.correctAnswer === index.toString()}
                              onChange={() => setNewQuestion({ ...newQuestion, correctAnswer: index.toString() })}
                            />
                          ) : (
                            <Form.Check
                              type="checkbox"
                              checked={newQuestion.correctOptions.includes(index)}
                              onChange={() => handleCorrectOptionChange(index)}
                            />
                          )}
                        </Col>
                        <Col md={11}>
                          <Form.Control
                            type="text"
                            value={option}
                            onChange={(e) => handleOptionChange(index, e.target.value)}
                            placeholder={`Option ${String.fromCharCode(65 + index)}`}
                            required
                          />
                        </Col>
                      </Row>
                    ))}
                  </div>
                )}
                
                {newQuestion.questionType === 'integer' && (
                  <Form.Group className="mb-3">
                    <Form.Label>Correct Answer (Integer)</Form.Label>
                    <Form.Control
                      type="number"
                      name="correctAnswer"
                      value={newQuestion.correctAnswer}
                      onChange={handleQuestionChange}
                      placeholder="Enter correct integer answer"
                      required
                    />
                  </Form.Group>
                )}
                
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Marks</Form.Label>
                      <Form.Control
                        type="number"
                        name="marks"
                        value={newQuestion.marks}
                        onChange={handleQuestionChange}
                        min="0"
                        required
                      />
                    </Form.Group>
                  </Col>
                  
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Negative Marks</Form.Label>
                      <Form.Control
                        type="number"
                        name="negativeMarks"
                        value={newQuestion.negativeMarks}
                        onChange={handleQuestionChange}
                        min="0"
                        required
                      />
                    </Form.Group>
                  </Col>
                </Row>
                
                <Form.Group className="mb-3">
                  <Form.Label>Explanation (Optional)</Form.Label>
                  <Form.Control
                    as="textarea"
                    name="explanation"
                    value={newQuestion.explanation}
                    onChange={handleQuestionChange}
                    placeholder="Enter explanation for the correct answer"
                    rows={2}
                  />
                </Form.Group>
                
                <Button
                  variant="primary"
                  onClick={addQuestion}
                >
                  Add Question
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Tab>
      </Tabs>
      
      <div className="d-flex justify-content-between mt-4">
        <Button
          variant="secondary"
          onClick={() => navigate('/admin/tests')}
        >
          Cancel
        </Button>
        
        <Button
          variant="success"
          onClick={saveTest}
          disabled={saving}
        >
          {saving ? 'Saving...' : (id ? 'Update Test' : 'Create Test')}
        </Button>
      </div>
    </Container>
  );
};

export default TestManagement;