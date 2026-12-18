import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Award, BookOpen, Clock, Play, TrendingUp, ClipboardCheck } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import Layout from '../components/Layout';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('exams');
  const [student, setStudent] = useState(null);
  const [exams, setExams] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const auth = await axios.get('/api/auth/status', { withCredentials: true });
        if (auth.data.role !== 'student') {
          navigate('/');
          return;
        }
        const res = await axios.get('/api/student', { withCredentials: true });
        setStudent({ ...auth.data, ...res.data.student });
        setExams(res.data.exams || []);
        setHistory(res.data.history || []);
      } catch {
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [navigate]);

  const handleLogout = async () => {
    await axios.post('/api/logout', {}, { withCredentials: true });
    navigate('/');
  };

  const chartData = history.map((h, i) => ({
    name: h.exam_title?.slice(0, 14) || `Test ${i + 1}`,
    percent: h.total_marks > 0 ? Math.round((h.score / h.total_marks) * 100) : 0,
    score: h.score,
  }));

  const avgPct = chartData.length
    ? Math.round(chartData.reduce((a, b) => a + b.percent, 0) / chartData.length)
    : 0;
  const bestPct = chartData.length ? Math.max(...chartData.map((d) => d.percent)) : 0;

  const navItems = [
    { id: 'exams', label: 'Available Exams', shortLabel: 'Exams', icon: BookOpen },
    { id: 'history', label: 'Results & Trends', shortLabel: 'Results', icon: TrendingUp },
  ];

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading dashboard...</div>;
  }

  return (
    <Layout user={student} navItems={navItems} activeTab={tab} onTabChange={setTab} onLogout={handleLogout}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Welcome, {student?.full_name || student?.username}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Batch: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{student?.batch?.name}</span>
            </p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <div className="text-xs text-slate-500">Tests Taken</div>
            <div className="text-2xl font-bold tabular-nums mt-1">{history.length}</div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <div className="text-xs text-slate-500">Average Score</div>
            <div className="text-2xl font-bold tabular-nums mt-1 text-indigo-600 dark:text-indigo-400">{avgPct}%</div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <div className="text-xs text-slate-500">Best Score</div>
            <div className="text-2xl font-bold tabular-nums mt-1 text-emerald-600 dark:text-emerald-400">{bestPct}%</div>
          </div>
        </div>

        {tab === 'exams' && (
          <div className="space-y-4">
            <h2 className="font-display font-semibold text-lg">Available Exams for Your Batch</h2>
            {exams.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
                No active exams assigned to your batch right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {exams.map((ex) => (
                  <div key={ex.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          {ex.subject}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="w-3.5 h-3.5" /> {ex.duration_minutes} mins
                        </span>
                      </div>
                      <h3 className="font-display font-semibold text-lg mt-2">{ex.title}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {ex.question_count} Questions • {ex.total_marks} Total Marks • Max {ex.max_tab_switches} tab switches
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(`/exam/${ex.id}`)}
                      disabled={ex.question_count === 0}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold transition"
                    >
                      <Play className="w-4 h-4" /> Start Exam
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'history' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center gap-2 mb-4">
                <Award className="w-5 h-5 text-indigo-600" />
                <h2 className="font-display font-semibold text-lg">Score Trend (%)</h2>
              </div>
              {chartData.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">Take an exam to see your score trend chart.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Area type="monotone" dataKey="percent" stroke="#4f46e5" fill="#6366f1" fillOpacity={0.2} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center gap-2 mb-3">
                <ClipboardCheck className="w-5 h-5 text-emerald-600" />
                <h2 className="font-display font-semibold text-lg">Past Exam Attempts</h2>
              </div>
              {history.length === 0 ? (
                <p className="text-sm text-slate-500">No past attempts yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[...history].reverse().map((h) => (
                    <div key={h.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm">{h.exam_title}</div>
                        <div className="text-xs text-slate-500">{h.subject} • {h.submitted_at || 'Completed'}</div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-bold text-sm tabular-nums">{h.score} / {h.total_marks || '-'}</span>
                        <button
                          onClick={() => navigate(`/result/${h.id}`)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100"
                        >
                          Review Answers
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
