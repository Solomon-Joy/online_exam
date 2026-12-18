import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  BarChart3, BookOpen, CheckCircle2, ClipboardList, Download,
  FileSpreadsheet, FolderKanban, ImagePlus, Layers, Plus,
  Trash2, Users, AlertTriangle, ShieldAlert, Copy, Shuffle, Calendar
} from 'lucide-react';
import Layout from '../components/Layout';
import { toast as sonnerToast } from 'sonner';

const KERALA_SUBJECTS = [
  'Maths', 'Physics', 'Chemistry', 'Biology',
  'Social Science', 'English', 'Malayalam', 'Hindi', 'IT'
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState({
    batches: [],
    exams: [],
    questions: [],
    results: [],
    submissions: [],
    students: [],
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Batch form
  const [batchName, setBatchName] = useState('');
  const [batchDesc, setBatchDesc] = useState('');

  // Exam form with Sections (SSLC Part A / Part B / Part C)
  const [examTitle, setExamTitle] = useState('');
  const [examSubject, setExamSubject] = useState('Maths');
  const [examBatchId, setExamBatchId] = useState('');
  const [examDuration, setExamDuration] = useState('30');
  const [examMaxTabs, setExamMaxTabs] = useState('3');
  const [examStartTime, setExamStartTime] = useState('');
  const [examEndTime, setExamEndTime] = useState('');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [resultExamFilter, setResultExamFilter] = useState('all');
  const [sections, setSections] = useState([
    { name: 'Part A – Objective (MCQ)', instructions: 'Answer all questions.', answer_any: '', question_ids: [] },
    { name: 'Part B – Short Answer', instructions: 'Answer any 2 questions.', answer_any: '2', question_ids: [] },
    { name: 'Part C – Long Answer', instructions: 'Answer any 1 question.', answer_any: '1', question_ids: [] },
  ]);
  const [activeSecIdx, setActiveSecIdx] = useState(0);

  // Question form
  const [qType, setQType] = useState('mcq');
  const [qText, setQText] = useState('');
  const [qSubject, setQSubject] = useState('Maths');
  const [qTopic, setQTopic] = useState('');
  const [qMarks, setQMarks] = useState('1');
  const [op1, setOp1] = useState('');
  const [op2, setOp2] = useState('');
  const [op3, setOp3] = useState('');
  const [op4, setOp4] = useState('');
  const [answer, setAnswer] = useState('');
  const [explanation, setExplanation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [attachExamId, setAttachExamId] = useState('');
  const [bankFilter, setBankFilter] = useState('');

  // Grading state
  const [gradeInputs, setGradeInputs] = useState({});

  const notify = (msg) => {
    sonnerToast.success(msg);
  };

  const loadAll = async () => {
    try {
      const auth = await axios.get('/api/auth/status', { withCredentials: true });
      if (auth.data.role !== 'admin') {
        navigate('/');
        return;
      }
      setUser(auth.data);
      const res = await axios.get('/api/admin', { withCredentials: true });
      setData(res.data);
      if (res.data.batches?.length && !examBatchId) {
        const sslc = res.data.batches.find((b) => b.name.includes('10'));
        setExamBatchId(String(sslc ? sslc.id : res.data.batches[0].id));
      }
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleLogout = async () => {
    await axios.post('/api/logout', {}, { withCredentials: true });
    navigate('/');
  };

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    await axios.post('/api/batches', { name: batchName, description: batchDesc }, { withCredentials: true });
    setBatchName('');
    setBatchDesc('');
    notify('Batch created');
    loadAll();
  };

  const handleDeleteBatch = async (id) => {
    await axios.post(`/api/batches/${id}/delete`, {}, { withCredentials: true });
    notify('Batch deleted');
    loadAll();
  };

  const toggleQuestionInSection = (qid) => {
    setSections((prev) =>
      prev.map((sec, idx) => {
        if (idx !== activeSecIdx) return sec;
        const exists = sec.question_ids.includes(qid);
        return {
          ...sec,
          question_ids: exists
            ? sec.question_ids.filter((x) => x !== qid)
            : [...sec.question_ids, qid],
        };
      })
    );
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    const nonEmptySections = sections.filter((s) => s.question_ids.length > 0);
    await axios.post('/api/exams', {
      title: examTitle,
      subject: examSubject,
      batch_id: Number(examBatchId) || 1,
      duration_minutes: Number(examDuration) || 30,
      max_tab_switches: Number(examMaxTabs) || 3,
      start_time: examStartTime,
      end_time: examEndTime,
      shuffle_questions: shuffleQuestions,
      sections: nonEmptySections,
    }, { withCredentials: true });
    setExamTitle('');
    setExamStartTime('');
    setExamEndTime('');
    setSections((prev) => prev.map((s) => ({ ...s, question_ids: [] })));
    notify('Exam created with sections');
    loadAll();
  };

  const handleToggleExam = async (id) => {
    await axios.post(`/api/exams/${id}/toggle`, {}, { withCredentials: true });
    loadAll();
  };

  const handleDeleteExam = async (id) => {
    await axios.post(`/api/exams/${id}/delete`, {}, { withCredentials: true });
    notify('Exam deleted');
    loadAll();
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    const res = await axios.post('/api/question/upload-image', fd, { withCredentials: true });
    setImageUrl(res.data.image_url);
    notify('Image uploaded');
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    await axios.post('/api/question/add', {
      question: qText,
      qtype: qType,
      marks: Number(qMarks) || 1,
      subject: qSubject,
      topic: qTopic,
      op1, op2, op3, op4,
      answer,
      explanation,
      image_url: imageUrl,
      exam_id: attachExamId ? Number(attachExamId) : null,
    }, { withCredentials: true });
    setQText(''); setOp1(''); setOp2(''); setOp3(''); setOp4('');
    setAnswer(''); setExplanation(''); setImageUrl(''); setQTopic('');
    notify('Question added to Question Bank');
    loadAll();
  };

  const handleFileImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('subject', qSubject);
    if (attachExamId) fd.append('exam_id', attachExamId);
    try {
      const res = await axios.post('/api/questions/import-file', fd, { withCredentials: true });
      notify(res.data.message);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.error || 'Could not import file');
    } finally {
      e.target.value = '';
    }
  };

  const downloadSampleCsv = () => {
    const csv = [
      'question,op1,op2,op3,op4,answer,qtype,marks,subject,topic,explanation',
      '"What is the common difference of 4, 7, 10, ...?","2","3","4","5","3","mcq","1","Maths","Arithmetic Sequences","7 - 4 = 3"',
      '"Find the 8th term of the AP 2, 5, 8, ...","","","","","","short","2","Maths","Arithmetic Sequences","a + 7d = 2 + 21 = 23"',
      '"Prove that the angle in a semicircle is 90 degrees.","","","","","","long","4","Maths","Circles","Central angle is 180, inscribed angle is half."'
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sslc_sample_questions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteQuestion = async (id) => {
    await axios.post(`/api/question/${id}/delete`, {}, { withCredentials: true });
    notify('Question deleted');
    loadAll();
  };

  const handleGrade = async (subId) => {
    const marks = gradeInputs[subId] ?? 0;
    await axios.post('/api/grade', { submission_id: subId, marks }, { withCredentials: true });
    notify('Answer graded');
    loadAll();
  };

  const navItems = [
    { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: BarChart3 },
    { id: 'batches', label: 'Classes & Students', shortLabel: 'Classes', icon: Users },
    { id: 'exams', label: 'SSLC Exams', shortLabel: 'Exams', icon: ClipboardList },
    { id: 'bank', label: 'Question Bank', shortLabel: 'Bank', icon: BookOpen },
    { id: 'grading', label: 'Results & Proctoring', shortLabel: 'Results', icon: CheckCircle2 },
  ];

  const filteredQuestions = data.questions.filter((q) => {
    if (!bankFilter.trim()) return true;
    const s = bankFilter.toLowerCase();
    return (
      q.question?.toLowerCase().includes(s) ||
      q.subject?.toLowerCase().includes(s) ||
      q.topic?.toLowerCase().includes(s) ||
      q.qtype?.toLowerCase().includes(s)
    );
  });

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading workspace...</div>;
  }

  return (
    <Layout user={user} navItems={navItems} activeTab={tab} onTabChange={setTab} onLogout={handleLogout}>
      {toast && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
          {toast}
        </div>
      )}

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold">Teacher Overview (Kerala SCERT)</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Manage Classes 7–10 (SSLC), section-wise exams, and anti-malpractice logs.</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Classes', value: data.batches.length, icon: FolderKanban, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60' },
              { label: 'Students', value: data.students.length, icon: Users, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60' },
              { label: 'Exams', value: data.exams.length, icon: ClipboardList, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60' },
              { label: 'Question Bank', value: data.questions.length, icon: Layers, color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/60' },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold tabular-nums">{s.value}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{s.label}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <h2 className="font-display font-semibold text-lg mb-3">Recent Submissions &amp; Proctoring</h2>
            {data.results.length === 0 ? (
              <p className="text-sm text-slate-500">No exam submissions yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-4">Student</th>
                      <th className="py-2 pr-4">Exam</th>
                      <th className="py-2 pr-4">Score</th>
                      <th className="py-2">Violations (Tabs / FS / Copy)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.results.slice(0, 8).map((r) => {
                      const totalViol = (r.tab_switches || 0) + (r.fullscreen_exits || 0) + (r.copy_attempts || 0);
                      return (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-4 font-medium">{r.full_name || r.username}</td>
                          <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-400">{r.exam_title}</td>
                          <td className="py-2.5 pr-4 font-semibold tabular-nums">{r.score} / {r.total_marks || '-'}</td>
                          <td className="py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              totalViol > 0 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}>
                              {r.tab_switches || 0} / {r.fullscreen_exits || 0} / {r.copy_attempts || 0}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BATCHES & STUDENTS */}
      {tab === 'batches' && (
        <div className="space-y-6">
          <h1 className="font-display text-2xl font-bold">Classes &amp; Students</h1>

          <form onSubmit={handleCreateBatch} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Class / Batch Name</label>
              <input value={batchName} onChange={(e) => setBatchName(e.target.value)} required placeholder="e.g. Class 10 (SSLC) - Batch B" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
              <input value={batchDesc} onChange={(e) => setBatchDesc(e.target.value)} placeholder="Kerala SCERT Morning Batch" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <button type="submit" className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold">
              <Plus className="w-4 h-4" /> Add Class
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.batches.map((b) => {
              const members = data.students.filter((s) => s.batch_id === b.id);
              return (
                <div key={b.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display font-semibold text-base">{b.name}</h3>
                      <p className="text-xs text-slate-500">{b.description || 'No description'}</p>
                    </div>
                    {b.id !== 1 && (
                      <button onClick={() => handleDeleteBatch(b.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="text-xs font-medium text-slate-500">Enrolled Students ({members.length})</div>
                  <div className="flex flex-wrap gap-1.5">
                    {members.length === 0 ? (
                      <span className="text-xs text-slate-400">No students yet</span>
                    ) : members.map((m) => (
                      <span key={m.username} className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium">
                        {m.full_name || m.username}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* EXAMS WITH SSLC SECTIONS */}
      {tab === 'exams' && (
        <div className="space-y-6">
          <h1 className="font-display text-2xl font-bold">SSLC &amp; Class Exams</h1>

          <form onSubmit={handleCreateExam} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="font-display font-semibold text-base">Create Section-Based Exam (Part A / B / C)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} required placeholder="Exam Title (e.g. SSLC Physics Ch 2)" className="lg:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <select value={examSubject} onChange={(e) => setExamSubject(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {KERALA_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={examBatchId} onChange={(e) => setExamBatchId(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {data.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min="1" value={examDuration} onChange={(e) => setExamDuration(e.target.value)} title="Duration (min)" placeholder="Min" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <input type="number" min="1" value={examMaxTabs} onChange={(e) => setExamMaxTabs(e.target.value)} title="Max Tab Switches" placeholder="Tabs" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Window Start (optional)</label>
                <input type="datetime-local" value={examStartTime} onChange={(e) => setExamStartTime(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Window End (optional)</label>
                <input type="datetime-local" value={examEndTime} onChange={(e) => setExamEndTime(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-4">
                <input type="checkbox" checked={shuffleQuestions} onChange={(e) => setShuffleQuestions(e.target.checked)} className="accent-indigo-600 w-4 h-4" />
                <Shuffle className="w-3.5 h-3.5 text-indigo-600" /> Shuffle Questions &amp; MCQ Options
              </label>
            </div>

            {/* Section Tabs */}
            <div className="space-y-3 border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-800/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {sections.map((sec, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setActiveSecIdx(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                        activeSecIdx === idx
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sec.name.split('–')[0].trim()} ({sec.question_ids.length})
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSections([...sections, { name: `Part ${String.fromCharCode(65 + sections.length)}`, instructions: '', answer_any: '', question_ids: [] }]);
                    setActiveSecIdx(sections.length);
                  }}
                  className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                >
                  + Add Section
                </button>
              </div>

              {sections[activeSecIdx] && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={sections[activeSecIdx].name}
                    onChange={(e) => setSections((prev) => prev.map((s, i) => i === activeSecIdx ? { ...s, name: e.target.value } : s))}
                    placeholder="Section Name"
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <input
                    value={sections[activeSecIdx].instructions}
                    onChange={(e) => setSections((prev) => prev.map((s, i) => i === activeSecIdx ? { ...s, instructions: e.target.value } : s))}
                    placeholder="Instructions (e.g. Answer any 2)"
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    value={sections[activeSecIdx].answer_any}
                    onChange={(e) => setSections((prev) => prev.map((s, i) => i === activeSecIdx ? { ...s, answer_any: e.target.value } : s))}
                    placeholder="Answer any X (blank = all)"
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
              )}

              <div className="max-h-44 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                {data.questions.map((q) => {
                  const checked = sections[activeSecIdx]?.question_ids.includes(q.id);
                  return (
                    <label key={q.id} className="flex items-center gap-3 px-3 py-2 text-xs sm:text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleQuestionInSection(q.id)}
                        className="accent-indigo-600"
                      />
                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold uppercase">{q.qtype}</span>
                      <span className="flex-1 truncate">{q.question}</span>
                      <span className="text-xs text-slate-500">{q.subject} • {q.marks}m</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold">
              Create Exam
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.exams.map((ex) => (
              <div key={ex.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-semibold text-base">{ex.title}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${ex.is_active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-600'}`}>
                      {ex.is_active ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {ex.batch_name} • {ex.subject} • {ex.duration_minutes} mins • Max {ex.max_tab_switches} tab switches
                  </p>
                  {ex.sections?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {ex.sections.map((s) => (
                        <span key={s.id} className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {s.name}{s.answer_any ? ` (Any ${s.answer_any})` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-400">{ex.question_count} Questions</span>
                  <div className="flex gap-2">
                    <button onClick={() => handleToggleExam(ex.id)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                      {ex.is_active ? 'Hide' : 'Activate'}
                    </button>
                    <button onClick={() => handleDeleteExam(ex.id)} className="px-3 py-1.5 rounded-lg text-rose-600 border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* QUESTION BANK */}
      {tab === 'bank' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold">Question Bank</h1>
            <div className="flex items-center gap-2">
              <button onClick={downloadSampleCsv} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50">
                <Download className="w-4 h-4" /> SSLC Sample CSV
              </button>
              <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                <FileSpreadsheet className="w-4 h-4" /> Import Any File (PDF / Word / Excel / CSV)
                <input type="file" accept=".csv,.tsv,.xlsx,.xls,.json,.txt,.docx,.pdf" onChange={handleFileImport} className="hidden" />
              </label>
            </div>
          </div>

          <form onSubmit={handleAddQuestion} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <select
                value={qType}
                onChange={(e) => {
                  const val = e.target.value;
                  setQType(val);
                  if (val === 'mcq') setQMarks('1');
                  else if (val === 'short') setQMarks('2');
                  else setQMarks('4');
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="mcq">MCQ (1 Mark)</option>
                <option value="short">Short Answer (2-3 Marks)</option>
                <option value="long">Long Answer (4-5 Marks)</option>
              </select>
              <select value={qSubject} onChange={(e) => setQSubject(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {KERALA_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input value={qTopic} onChange={(e) => setQTopic(e.target.value)} placeholder="Chapter / Topic" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <input type="number" min="1" value={qMarks} onChange={(e) => setQMarks(e.target.value)} placeholder="Marks" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <select value={attachExamId} onChange={(e) => setAttachExamId(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">Save to Bank only</option>
                {data.exams.map((ex) => <option key={ex.id} value={ex.id}>Attach: {ex.title}</option>)}
              </select>
            </div>

            <textarea value={qText} onChange={(e) => setQText(e.target.value)} required rows="2" placeholder="Enter question text..." className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <ImagePlus className="w-4 h-4 text-indigo-600" />
                {imageUrl ? 'Change Diagram/Image' : 'Upload Diagram/Image'}
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              {imageUrl && <img src={imageUrl} alt="Preview" className="h-12 rounded-lg border border-slate-200" />}
            </div>

            {qType === 'mcq' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input value={op1} onChange={(e) => setOp1(e.target.value)} required placeholder="Option 1" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <input value={op2} onChange={(e) => setOp2(e.target.value)} required placeholder="Option 2" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <input value={op3} onChange={(e) => setOp3(e.target.value)} required placeholder="Option 3" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <input value={op4} onChange={(e) => setOp4(e.target.value)} required placeholder="Option 4" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <input value={answer} onChange={(e) => setAnswer(e.target.value)} required placeholder="Exact Correct Answer" className="px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30 text-sm" />
              </div>
            )}

            <input value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Answer key / model solution (shown to students during review)" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />

            <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold">
              Add Question
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-semibold text-base">All Questions ({filteredQuestions.length})</h2>
              <input value={bankFilter} onChange={(e) => setBankFilter(e.target.value)} placeholder="Filter by subject, topic, type (mcq/short/long)..." className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm w-full sm:w-72" />
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredQuestions.map((q) => (
                <div key={q.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-medium uppercase">{q.qtype}</span>
                      <span className="text-slate-500">{q.subject}{q.topic ? ` • ${q.topic}` : ''} • {q.marks}m</span>
                    </div>
                    <p className="text-sm font-medium">{q.question}</p>
                    {q.image_url && <img src={q.image_url} alt="Question diagram" className="h-20 rounded-lg border border-slate-200 mt-1" />}
                    {q.qtype === 'mcq' && <p className="text-xs text-emerald-600 dark:text-emerald-400">Answer: {q.answer}</p>}
                  </div>
                  <button onClick={() => handleDeleteQuestion(q.id)} className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* RESULTS & PROCTORING */}
      {tab === 'grading' && (
        <div className="space-y-6">
          <h1 className="font-display text-2xl font-bold">Results, Grading &amp; Proctoring Logs</h1>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="font-display font-semibold text-base">Short &amp; Long Answer Grading Queue</h2>
            {data.submissions.length === 0 ? (
              <p className="text-sm text-slate-500">No short/long answer submissions to grade.</p>
            ) : (
              <div className="space-y-3">
                {data.submissions.map((s) => (
                  <div key={s.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {s.username} • {s.exam_title} • <span className="uppercase text-indigo-600">{s.qtype || 'long'}</span>
                      </span>
                      <span>Max Marks: {s.marks} {s.awarded_marks !== null ? `• Graded: ${s.awarded_marks}` : '• Pending'}</span>
                    </div>
                    <p className="text-sm font-medium">{s.question}</p>
                    <p className="text-sm bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg whitespace-pre-wrap">{s.answer_text}</p>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max={s.marks}
                        placeholder="Marks"
                        value={gradeInputs[s.id] ?? (s.awarded_marks ?? '')}
                        onChange={(e) => setGradeInputs({ ...gradeInputs, [s.id]: e.target.value })}
                        className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                      />
                      <button onClick={() => handleGrade(s.id)} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold">
                        Save Grade
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            {(() => {
              const getSslcGrade = (score, total) => {
                if (!total || total <= 0) return '-';
                const pct = (score / total) * 100;
                if (pct >= 90) return 'A+';
                if (pct >= 80) return 'A';
                if (pct >= 70) return 'B+';
                if (pct >= 60) return 'B';
                if (pct >= 50) return 'C+';
                if (pct >= 40) return 'C';
                if (pct >= 30) return 'D+';
                return 'D';
              };

              const filteredResults = data.results
                .filter((r) => resultExamFilter === 'all' || String(r.exam_id) === resultExamFilter)
                .slice()
                .sort((a, b) => (b.score || 0) - (a.score || 0));

              const exportRankCsv = () => {
                const header = 'Rank,Student,Class,Exam,Score,Total Marks,Percent,SSLC Grade,Tab Switches,Fullscreen Exits,Copy Attempts\n';
                const rows = filteredResults.map((r, i) => {
                  const pct = r.total_marks > 0 ? Math.round((r.score / r.total_marks) * 100) : 0;
                  const grade = getSslcGrade(r.score, r.total_marks);
                  return [
                    i + 1,
                    `"${(r.full_name || r.username).replace(/"/g, '""')}"`,
                    `"${r.batch_name}"`,
                    `"${r.exam_title.replace(/"/g, '""')}"`,
                    r.score,
                    r.total_marks || 0,
                    `${pct}%`,
                    grade,
                    r.tab_switches || 0,
                    r.fullscreen_exits || 0,
                    r.copy_attempts || 0,
                  ].join(',');
                });
                const blob = new Blob([header + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'rank_list.csv';
                a.click();
                URL.revokeObjectURL(url);
                notify('Rank list CSV downloaded');
              };

              const copyWhatsappSummary = async () => {
                const examLabel = resultExamFilter === 'all'
                  ? 'All Exams'
                  : (data.exams.find((e) => String(e.id) === resultExamFilter)?.title || 'Exam');
                const lines = [
                  `*MASTERS TUITION CLASSES — RANK LIST*`,
                  `*${examLabel}*`,
                  '',
                  ...filteredResults.map((r, i) => {
                    const grade = getSslcGrade(r.score, r.total_marks);
                    return `${i + 1}. ${r.full_name || r.username} — *${r.score}/${r.total_marks || '-'}* (Grade: ${grade})`;
                  }),
                ];
                await navigator.clipboard.writeText(lines.join('\n'));
                notify('WhatsApp rank summary copied to clipboard!');
              };

              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-5 h-5 text-amber-600" />
                      <h2 className="font-display font-semibold text-base">Rank List &amp; Anti-Malpractice Log</h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={resultExamFilter}
                        onChange={(e) => setResultExamFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                      >
                        <option value="all">All Exams</option>
                        {data.exams.map((ex) => (
                          <option key={ex.id} value={String(ex.id)}>{ex.title}</option>
                        ))}
                      </select>
                      <button onClick={exportRankCsv} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">
                        <Download className="w-3.5 h-3.5" /> Export CSV
                      </button>
                      <button onClick={copyWhatsappSummary} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
                        <Copy className="w-3.5 h-3.5" /> Copy WhatsApp Summary
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2 pr-3">Rank</th>
                          <th className="py-2 pr-4">Student</th>
                          <th className="py-2 pr-4">Class</th>
                          <th className="py-2 pr-4">Exam</th>
                          <th className="py-2 pr-3">Score</th>
                          <th className="py-2 pr-3">Grade</th>
                          <th className="py-2 pr-3">Tabs</th>
                          <th className="py-2 pr-3">FS Exits</th>
                          <th className="py-2 pr-3">Copy</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredResults.map((r, idx) => (
                          <tr key={r.id}>
                            <td className="py-2.5 pr-3 font-bold tabular-nums">#{idx + 1}</td>
                            <td className="py-2.5 pr-4 font-medium">{r.full_name || r.username}</td>
                            <td className="py-2.5 pr-4 text-slate-500">{r.batch_name}</td>
                            <td className="py-2.5 pr-4">{r.exam_title}</td>
                            <td className="py-2.5 pr-3 font-semibold tabular-nums">{r.score} / {r.total_marks || '-'}</td>
                            <td className="py-2.5 pr-3 font-bold text-indigo-600 dark:text-indigo-400">{getSslcGrade(r.score, r.total_marks)}</td>
                            <td className="py-2.5 pr-3">
                              {r.tab_switches > 0 ? <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-semibold"><AlertTriangle className="w-3.5 h-3.5" /> {r.tab_switches}</span> : '0'}
                            </td>
                            <td className="py-2.5 pr-3">
                              {r.fullscreen_exits > 0 ? <span className="text-xs text-amber-600 font-semibold">{r.fullscreen_exits}</span> : '0'}
                            </td>
                            <td className="py-2.5 pr-3">
                              {r.copy_attempts > 0 ? <span className="text-xs text-rose-600 font-semibold">{r.copy_attempts}</span> : '0'}
                            </td>
                            <td className="py-2.5">
                              <button onClick={() => navigate(`/result/${r.id}`)} className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                                View Review
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </Layout>
  );
}
