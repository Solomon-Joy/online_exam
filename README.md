# Master's Exam Portal - React.js Frontend

A modern, responsive React.js UI for your online exam system. This React frontend communicates with the Flask backend via REST API.

## 🚀 Features

- **Modern UI**: Beautiful gradient design with smooth animations
- **Responsive**: Works perfectly on desktop and mobile devices
- **Fast**: Built with Vite for lightning-fast development and production builds
- **Real-time Progress**: Track exam progress as you answer questions
- **Role-based Access**: Separate dashboards for students and admins
- **Easy Grading**: Admin interface for grading essay questions

## 📋 Project Structure

```
online_exam/
├── src/
│   ├── components/
│   │   └── Header.jsx          # Navigation header
│   ├── pages/
│   │   ├── Login.jsx           # Login page
│   │   ├── Register.jsx        # Registration page
│   │   ├── StudentDashboard.jsx # Student home
│   │   ├── Exam.jsx            # Exam interface
│   │   ├── Result.jsx          # Result display
│   │   ├── AdminDashboard.jsx  # Admin panel
│   │   └── AddQuestion.jsx     # Add questions
│   ├── App.jsx                 # Main app with routing
│   ├── main.jsx                # Entry point
│   └── index.css               # Global styles
├── package.json                # Dependencies
├── vite.config.js              # Vite configuration
├── index.html                  # HTML template
├── app.py                      # Flask backend (API)
└── database.db                 # SQLite database
```

## ⚙️ Setup Instructions

### 1. Install Node.js Dependencies

```bash
npm install
```

### 2. Install Python Dependencies

The Flask backend needs `flask-cors` for the React frontend:

```bash
pip install flask flask-cors
```

### 3. Run the Backend (Flask API)

Start the Flask server on port 5000:

```bash
python app.py
```

The backend will be available at `http://localhost:5000`

### 4. Run the Frontend (React + Vite) - In a New Terminal

```bash
npm run dev
```

The React frontend will be available at `http://localhost:3000`

Vite automatically proxies API calls to the Flask backend, so you can call `/api/...` routes and they'll be forwarded to `http://localhost:5000/...`

## 🔐 Default Credentials

- **Admin**: username: `admin` | password: `admin123` | role: `admin`
- **Student**: Register a new account or use any registered student account

## 📚 Features Breakdown

### Student Features
- ✅ Login & Registration
- ✅ Dashboard with exam instructions
- ✅ MCQ and Essay questions in one exam
- ✅ Real-time progress tracking
- ✅ Auto-grading for MCQ questions
- ✅ Result display with score

### Admin Features
- ✅ Login
- ✅ Add questions (MCQ or Essay)
- ✅ View all questions
- ✅ View student results
- ✅ Grade essay submissions
- ✅ Delete questions

## 🛠️ Technology Stack

**Frontend:**
- React 18
- React Router v6
- Axios (HTTP client)
- Vite (Build tool)
- CSS3 (Modern styling)

**Backend:**
- Flask (Python web framework)
- SQLite (Database)
- CORS enabled for cross-origin requests

## 📝 API Endpoints

### Authentication
- `POST /login` - User login
- `POST /register` - Student registration
- `POST /logout` - User logout
- `GET /auth/status` - Check authentication status

### Student Routes
- `GET /exam` - Fetch exam questions
- `POST /exam/submit` - Submit exam answers

### Admin Routes
- `GET /admin` - Get dashboard data (questions, results, submissions)
- `POST /question/add` - Add new question
- `POST /question/<id>/delete` - Delete question
- `POST /grade` - Grade essay submission

## 🎨 UI Highlights

- **Gradient Background**: Modern teal-blue gradient
- **Card-based Layout**: Clean, organized information display
- **Progress Bar**: Visual exam progress indicator
- **Responsive Tables**: Data displays cleanly on all screen sizes
- **Smooth Animations**: Button hover effects and transitions
- **Accessibility**: Proper form labels and focus states

## 🚀 Production Build

To build for production:

```bash
npm run build
```

This creates an optimized build in the `dist/` folder.

To preview the build:

```bash
npm run preview
```

## 🔧 Troubleshooting

### CORS Errors
- Make sure `flask-cors` is installed: `pip install flask-cors`
- Ensure Flask backend is running on `http://localhost:5000`

### Cannot reach Flask backend
- Check that Flask app is running: `python app.py`
- Verify port 5000 is not in use
- Check Vite proxy configuration in `vite.config.js`

### Styles not loading
- Make sure you're running the dev server: `npm run dev`
- Clear browser cache and reload

## 📄 License

This project is part of the Master's Exam Portal system.
