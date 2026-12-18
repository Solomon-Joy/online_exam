# Quick Reference

## Installation & Startup

### First Time Setup
```bash
npm install
pip install -r requirements.txt
```

### Start Development Servers

**Terminal 1 - Flask Backend:**
```bash
python app.py
```
→ Runs on http://localhost:5000

**Terminal 2 - React Frontend:**
```bash
npm run dev
```
→ Runs on http://localhost:3000

## Default Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | admin | admin123 |
| Student | (Register any) | (Your choice) |

## Project Structure

```
online_exam/
├── src/                          # React source code
│   ├── App.jsx                   # Main component
│   ├── index.css                 # All styles
│   ├── components/Header.jsx     # Navigation
│   └── pages/                    # Page components
├── app.py                        # Flask backend & API
├── package.json                  # Node dependencies
├── vite.config.js                # Vite config
├── requirements.txt              # Python dependencies
├── README.md                     # Setup guide
├── MIGRATION_GUIDE.md            # Detailed migration info
└── database.db                   # SQLite database
```

## Routes

### Public Routes
- `GET /` → Login page
- `POST /login` → Authenticate user
- `POST /register` → Create new student

### Student Routes
- `GET /student` → Dashboard
- `GET /exam` → Exam questions
- `POST /exam/submit` → Submit answers

### Admin Routes
- `GET /admin` → Dashboard with all data
- `POST /question/add` → Add question
- `POST /question/<id>/delete` → Delete question
- `POST /grade` → Grade essay

## Key Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `python app.py` | Start Flask backend |

## File Locations

| What | Where |
|------|-------|
| React components | `src/pages/` and `src/components/` |
| Styles | `src/index.css` |
| Flask routes | `app.py` |
| Database | `database.db` |
| Config files | `vite.config.js`, `package.json` |

## UI Colors

```css
--primary: #3fb37f           /* Teal Green - Buttons, Links */
--primary-dark: #2aa06a      /* Darker Green - Hover state */
--bg-1: #0e2327              /* Dark Teal - Main background */
--bg-2: #14343a              /* Darker Teal - Gradient */
--card-bg: rgba(255,255,255,0.98)  /* Card background */
```

## Component Template

```jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function MyComponent() {
  const [data, setData] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    // Fetch data
  }, [])

  return (
    <div className="panel">
      <h2>Component Title</h2>
      <button className="button button-primary">Click me</button>
    </div>
  )
}
```

## API Call Template

```javascript
// GET request
const response = await axios.get('/api/endpoint')

// POST request
const response = await axios.post('/api/endpoint', {
  key: 'value'
})

// Error handling
try {
  const response = await axios.post('/api/endpoint', data)
  console.log(response.data)
} catch (error) {
  console.error(error.response?.data?.message || error.message)
}
```

## CSS Class Reference

| Class | Purpose |
|-------|---------|
| `.panel` | Card container for main content |
| `.card` | Smaller card for data display |
| `.button` `.button-primary` | Primary action button |
| `.button-secondary` | Secondary action button |
| `.button-danger` | Delete/dangerous action button |
| `.form-group` | Form input wrapper |
| `.grid` | Responsive grid layout |
| `.table` | Styled table |
| `.alert` `.alert-success/error/warning` | Alert messages |
| `.question-card` | Question container |
| `.progress-bar` | Progress indicator |

## Environment Setup

### Windows
1. Install Node.js from nodejs.org
2. Install Python from python.org
3. Run `setup.bat` in project folder
4. Start Flask and React in separate terminals

### macOS/Linux
1. Install Node.js: `brew install node`
2. Install Python: `brew install python`
3. Run `npm install && pip install -r requirements.txt`
4. Start Flask and React in separate terminals

## Debugging

### Browser Console
- Press F12 or right-click → Inspect
- Check Console tab for JavaScript errors
- Check Network tab for API requests

### Flask Terminal
- Shows database operations
- Shows Python errors
- Shows route requests

### React DevTools Browser Extension
- Install from Chrome Web Store
- Debug component state
- Inspect component props

## Common Errors & Fixes

| Error | Fix |
|-------|-----|
| Cannot GET /api/... | Flask backend not running |
| CORS error | Check flask-cors is installed |
| Login fails | Check database is initialized |
| Styles not loading | npm run dev must be running |
| Port 3000/5000 in use | Change port or kill process using it |

## Performance Tips

- Use `React.memo()` for expensive components
- Use `useCallback()` for event handlers
- Use `useMemo()` for expensive calculations
- Lazy load components with `React.lazy()`
- Minimize API calls with proper caching

## Next Steps

1. ✅ Setup is complete!
2. 📖 Read README.md for detailed info
3. 📚 Read MIGRATION_GUIDE.md for understanding changes
4. 🎨 Customize colors in `src/index.css`
5. 🚀 Build for production with `npm run build`

---

**Happy coding! 🎉**
