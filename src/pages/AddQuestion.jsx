import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function AddQuestion() {
  const [qtype, setQtype] = useState('mcq')
  const [question, setQuestion] = useState('')
  const [marks, setMarks] = useState(1)
  const [options, setOptions] = useState(['', '', '', ''])
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleOptionChange = (idx, value) => {
    const newOptions = [...options]
    newOptions[idx] = value
    setOptions(newOptions)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const payload = {
        question,
        qtype,
        marks: parseInt(marks) || 1
      }

      if (qtype === 'mcq') {
        if (!options.every(opt => opt.trim())) {
          setError('All options are required for MCQ')
          setLoading(false)
          return
        }
        if (!answer) {
          setError('Please select the correct answer')
          setLoading(false)
          return
        }
        payload.op1 = options[0]
        payload.op2 = options[1]
        payload.op3 = options[2]
        payload.op4 = options[3]
        payload.answer = answer
      }

      await axios.post('/api/question/add', payload)
      navigate('/admin')
    } catch (error) {
      setError(error.response?.data?.message || 'Error adding question')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 style={{ marginBottom: '2rem' }}>Add New Question</h1>

      <div className="panel" style={{ maxWidth: '800px' }}>
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Question Type</label>
            <select value={qtype} onChange={(e) => setQtype(e.target.value)}>
              <option value="mcq">Multiple Choice (MCQ)</option>
              <option value="essay">Essay</option>
            </select>
          </div>

          <div className="form-group">
            <label>Question</label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Enter the question"
              rows="4"
              required
            />
          </div>

          <div className="form-group">
            <label>Marks</label>
            <input
              type="number"
              value={marks}
              onChange={(e) => setMarks(e.target.value)}
              min="1"
              required
            />
          </div>

          {qtype === 'mcq' && (
            <>
              <h3 style={{ marginTop: '1.5rem' }}>Options</h3>
              {[0, 1, 2, 3].map(idx => (
                <div key={idx} className="form-group">
                  <label>Option {idx + 1}</label>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <input
                      type="text"
                      value={options[idx]}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      placeholder={`Enter option ${idx + 1}`}
                      required
                      style={{ flex: 1 }}
                    />
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '400' }}>
                      <input
                        type="radio"
                        name="correct-answer"
                        checked={answer === options[idx]}
                        onChange={() => setAnswer(options[idx])}
                      />
                      Correct
                    </label>
                  </div>
                </div>
              ))}
            </>
          )}

          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button type="submit" className="button button-primary" disabled={loading}>
              {loading ? <span className="spinner"></span> : null}
              {loading ? 'Adding...' : 'Add Question'}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => navigate('/admin')}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
