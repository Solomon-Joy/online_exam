import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  AlertTriangle, Bookmark, CheckCircle2, ChevronLeft, ChevronRight,
  Clock, Maximize2, Send, ShieldCheck
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export default function Exam() {
  const { examId } = useParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [sections, setSections] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState(new Set());
  const [secondsLeft, setSecondsLeft] = useState(null);

  // Anti-malpractice counters
  const [tabSwitches, setTabSwitches] = useState(0);
  const [fullscreenExits, setFullscreenExits] = useState(0);
  const [copyAttempts, setCopyAttempts] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [warning, setWarning] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const submittedRef = useRef(false);
  const lastBlurRef = useRef(0);
  const answersRef = useRef({});
  const tabSwitchesRef = useRef(0);
  const fsExitsRef = useRef(0);
  const copyRef = useRef(0);

  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { tabSwitchesRef.current = tabSwitches; }, [tabSwitches]);
  useEffect(() => { fsExitsRef.current = fullscreenExits; }, [fullscreenExits]);
  useEffect(() => { copyRef.current = copyAttempts; }, [copyAttempts]);

  const submitExam = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      const res = await axios.post(
        `/api/exam/${examId}/submit`,
        {
          answers: answersRef.current,
          tab_switches: tabSwitchesRef.current,
          fullscreen_exits: fsExitsRef.current,
          copy_attempts: copyRef.current,
        },
        { withCredentials: true }
      );
      navigate(`/result/${res.data.result_id}`, { replace: true });
    } catch {
      submittedRef.current = false;
      setSubmitting(false);
      alert('Failed to submit exam. Please try again.');
    }
  }, [examId, navigate]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`/api/exam/${examId}`, { withCredentials: true });
        setExam(res.data.exam);
        setSections(res.data.sections || []);
        setQuestions(res.data.questions || []);
        setSecondsLeft((res.data.exam?.duration_minutes || 30) * 60);
      } catch {
        navigate('/student');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [examId, navigate]);

  const enterFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } catch {
      // Fallback if browser blocks fullscreen
    }
  };

  const handleStartExam = async () => {
    await enterFullscreen();
    setStarted(true);
  };

  // Countdown timer (runs only after started)
  useEffect(() => {
    if (!started || secondsLeft === null || submittedRef.current) return;
    if (secondsLeft <= 0) {
      submitExam();
      return;
    }
    const id = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [started, secondsLeft, submitExam]);

  // Tab-switch / window-blur detection
  useEffect(() => {
    if (!started || !exam) return;
    const recordSwitch = () => {
      const now = Date.now();
      if (now - lastBlurRef.current < 1000) return;
      lastBlurRef.current = now;
      setTabSwitches((prev) => {
        const next = prev + 1;
        if (next >= (exam.max_tab_switches || 3)) {
          setWarning(`Maximum tab switches (${exam.max_tab_switches}) reached. Auto-submitting...`);
          setTimeout(() => submitExam(), 800);
        } else {
          setWarning(`Tab switch detected (${next}/${exam.max_tab_switches}). Stay on the exam screen!`);
        }
        return next;
      });
    };
    const onVis = () => {
      if (document.hidden) recordSwitch();
    };
    window.addEventListener('blur', recordSwitch);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', recordSwitch);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [started, exam, submitExam]);

  // Fullscreen exit detection
  useEffect(() => {
    if (!started) return;
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active && !submittedRef.current) {
        setFullscreenExits((prev) => prev + 1);
        setWarning('Fullscreen exited! Please return to fullscreen mode.');
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [started]);

  // Copy / Paste / Cut / Right-Click block
  useEffect(() => {
    if (!started) return;
    const blockAction = (e) => {
      e.preventDefault();
      setCopyAttempts((prev) => prev + 1);
      setWarning('Copy, paste, and right-click are disabled during the exam.');
    };
    document.addEventListener('copy', blockAction);
    document.addEventListener('cut', blockAction);
    document.addEventListener('paste', blockAction);
    document.addEventListener('contextmenu', blockAction);
    return () => {
      document.removeEventListener('copy', blockAction);
      document.removeEventListener('cut', blockAction);
      document.removeEventListener('paste', blockAction);
      document.removeEventListener('contextmenu', blockAction);
    };
  }, [started]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading exam...</div>;
  }

  if (!exam || questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <p className="text-slate-500">No questions found in this exam.</p>
        <button onClick={() => navigate('/student')} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm">
          Back to Dashboard
        </button>
      </div>
    );
  }

  // Pre-exam Fullscreen & Rules Gate
  if (!started) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">{exam.subject}</div>
              <h1 className="font-display text-xl font-bold">{exam.title}</h1>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <div className="font-semibold text-slate-900 dark:text-slate-100">Exam Rules &amp; Proctoring:</div>
            <ul className="list-disc pl-5 space-y-1">
              <li>Duration: <strong>{exam.duration_minutes} minutes</strong> (auto-submits when time ends).</li>
              <li><strong>Fullscreen mode</strong> is required; exits are logged.</li>
              <li><strong>Tab switching</strong> is monitored (auto-submits at {exam.max_tab_switches} switches).</li>
              <li><strong>Copy, paste, and right-click</strong> are disabled and logged.</li>
            </ul>
          </div>

          {sections.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-500 uppercase">Exam Sections</div>
              {sections.map((s) => (
                <div key={s.id} className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-slate-500">{s.answer_any ? `Answer any ${s.answer_any}` : 'All compulsory'}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button onClick={() => navigate('/student')} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium">
              Cancel
            </button>
            <button onClick={handleStartExam} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold">
              <Maximize2 className="w-4 h-4" /> Enter Fullscreen &amp; Start Exam
            </button>
          </div>
        </div>
      </div>
    );
  }

  const q = questions[idx];
  const currentSec = sections.find((s) => s.id === q.section_id);
  const mins = String(Math.floor((secondsLeft || 0) / 60)).padStart(2, '0');
  const secs = String((secondsLeft || 0) % 60).padStart(2, '0');
  const lowTime = secondsLeft !== null && secondsLeft < 120;

  // Enforce "Answer any X" per section AND "A OR B" choice_group
  const canAnswerQuestion = (question) => {
    if (answers[String(question.id)]) return true; // already answered, allow changing
    if (question.choice_group) {
      const siblingAnswered = questions.find(
        (item) => item.id !== question.id && item.choice_group === question.choice_group && Boolean(answers[String(item.id)])
      );
      if (siblingAnswered) {
        setWarning(`Choice Question (${question.choice_group}): You already answered the other option. Clear it first to switch.`);
        return false;
      }
    }
    if (!question.section_id) return true;
    const sec = sections.find((s) => s.id === question.section_id);
    if (!sec || !sec.answer_any) return true;
    const answeredInSec = questions.filter(
      (item) => item.section_id === sec.id && Boolean(answers[String(item.id)])
    ).length;
    if (answeredInSec >= sec.answer_any) {
      setWarning(`You can only answer ${sec.answer_any} question(s) in "${sec.name}". Clear another question in this section first.`);
      return false;
    }
    return true;
  };

  const setAnswer = (qid, val) => {
    if (!canAnswerQuestion(q)) return;
    setAnswers({ ...answers, [String(qid)]: val });
  };

  const toggleMark = () => {
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(q.id)) next.delete(q.id);
      else next.add(q.id);
      return next;
    });
  };

  const groupedPalette = sections.length > 0
    ? sections.map((sec) => ({
        sec,
        items: questions.map((item, i) => ({ item, i })).filter(({ item }) => item.section_id === sec.id),
      }))
    : [{ sec: null, items: questions.map((item, i) => ({ item, i })) }];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col select-none">
      {/* Sticky Top Exam Header */}
      <header className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">{exam.subject}</div>
            <h1 className="font-display font-bold text-base sm:text-lg leading-tight">{exam.title}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {!isFullscreen && (
              <button onClick={enterFullscreen} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-xs font-semibold">
                <Maximize2 className="w-3.5 h-3.5" /> Re-enter Fullscreen
              </button>
            )}
            <span className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
              tabSwitches > 0
                ? 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}>
              Tabs: {tabSwitches}/{exam.max_tab_switches}
            </span>
            <span className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-mono font-bold text-sm tabular-nums ${
              lowTime
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 animate-pulse'
                : 'bg-slate-100 dark:bg-slate-800'
            }`}>
              <Clock className="w-4 h-4" /> {mins}:{secs}
            </span>
            <button
              onClick={() => { if (window.confirm('Submit your exam now?')) submitExam(); }}
              disabled={submitting}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold"
            >
              <Send className="w-3.5 h-3.5" /> {submitting ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </div>
      </header>

      {warning && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-900 px-4 py-2 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{warning}</span>
        </div>
      )}

      {/* Main Split Pane */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Question Card */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-6 overflow-hidden">
          <AnimatePresence mode="wait">
          <motion.div
            key={q.id}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            {currentSec && (
              <div className="px-3 py-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 text-xs">
                <span className="font-semibold text-indigo-700 dark:text-indigo-300">{currentSec.name}</span>
                {currentSec.instructions && <span className="text-slate-600 dark:text-slate-400"> — {currentSec.instructions}</span>}
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Question {idx + 1} of {questions.length}
                {q.choice_group && (
                  <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[11px]">
                    {q.choice_group} Choice (A or B)
                  </span>
                )}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-medium uppercase">
                {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'} • {q.qtype}
              </span>
            </div>

            <p className="text-base sm:text-lg font-medium leading-relaxed whitespace-pre-wrap">{q.question}</p>

            {q.image_url && (
              <img src={q.image_url} alt="Question diagram" className="max-h-64 rounded-xl border border-slate-200 dark:border-slate-700 object-contain" />
            )}

            {q.qtype === 'mcq' ? (
              <div className="space-y-2.5 pt-2">
                {[q.op1, q.op2, q.op3, q.op4].filter(Boolean).map((opt, i) => {
                  const selected = answers[String(q.id)] === opt;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setAnswer(q.id, opt)}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition flex items-center gap-3 ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:border-indigo-500 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}>
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <textarea
                rows={q.qtype === 'short' ? 3 : 7}
                value={answers[String(q.id)] || ''}
                onChange={(e) => setAnswer(q.id, e.target.value)}
                placeholder={q.qtype === 'short' ? 'Write a concise short answer (2-3 sentences)...' : 'Write your detailed step-by-step long answer...'}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 select-text"
              />
            )}
          </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMark}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition ${
                  marked.has(q.id)
                    ? 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                {marked.has(q.id) ? 'Marked for Review' : 'Mark for Review'}
              </button>
              {answers[String(q.id)] && (
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...answers };
                    delete next[String(q.id)];
                    setAnswers(next);
                  }}
                  className="px-3 py-2 rounded-xl text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx((i) => i - 1)}
                className="flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <button
                type="button"
                disabled={idx === questions.length - 1}
                onClick={() => setIdx((i) => i + 1)}
                className="flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-40"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Question Palette */}
        <aside className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 h-fit space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-sm">Question Palette</h2>
            <span className="text-xs text-slate-500">
              {Object.keys(answers).length}/{questions.length} Answered
            </span>
          </div>

          <div className="space-y-4">
            {groupedPalette.map(({ sec, items }, gIdx) => {
              const secAnswered = items.filter(({ item }) => Boolean(answers[String(item.id)])).length;
              return (
                <div key={sec?.id || gIdx} className="space-y-2">
                  {sec && (
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                      <span className="truncate">{sec.name}</span>
                      <span>{sec.answer_any ? `${secAnswered}/${sec.answer_any}` : `${secAnswered}/${items.length}`}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-5 gap-2">
                    {items.map(({ item, i }) => {
                      const isAnswered = Boolean(answers[String(item.id)]);
                      const isMarked = marked.has(item.id);
                      const isCurrent = i === idx;
                      let cls = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
                      if (isMarked) cls = 'bg-amber-400 text-slate-950 font-semibold';
                      else if (isAnswered) cls = 'bg-emerald-600 text-white font-semibold';
                      return (
                        <button
                          key={item.id}
                          onClick={() => setIdx(i)}
                          className={`h-9 rounded-xl text-xs transition ${cls} ${isCurrent ? 'ring-2 ring-indigo-600 ring-offset-2 dark:ring-offset-slate-900' : ''}`}
                        >
                          {i + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-500">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> Answered</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-amber-400 inline-block" /> Marked for Review</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-700 inline-block" /> Not Answered</div>
          </div>

          <button
            onClick={() => { if (window.confirm('Submit your exam now?')) submitExam(); }}
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            <CheckCircle2 className="w-4 h-4" /> Finish &amp; Submit
          </button>
        </aside>
      </div>
    </div>
  );
}
