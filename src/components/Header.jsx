import { useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function Header({ username, role, onLogout }) {
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await axios.post('/api/logout')
      onLogout()
      navigate('/')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  return (
    <header className="header">
      <div className="container">
        <div className="header-content">
          <h2>👨‍🎓 Master's Exam Portal</h2>
          <div className="header-controls">
            <span style={{ color: 'white', fontSize: '0.95rem' }}>
              Welcome, <strong>{username}</strong> ({role})
            </span>
            {role === 'admin' && (
              <button className="button button-secondary" onClick={() => navigate('/admin')}>
                Dashboard
              </button>
            )}
            {role === 'student' && (
              <button className="button button-secondary" onClick={() => navigate('/student')}>
                Dashboard
              </button>
            )}
            <button className="button button-secondary" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
