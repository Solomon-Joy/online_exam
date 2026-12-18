import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Award, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Badge } from '../components/ui/badge';

export default function Result() {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`/api/result/${resultId}/review`, { withCredentials: true })
      .then((res) => {
        setData(res.data);
        const r = res.data.result;
        const pct = r?.total_marks > 0 ? Math.round((r.score / r.total_marks) * 100) : 0;
        if (pct >= 60) {
          confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
        }
      })
      .catch(() => navigate('/student'))
      .finally(() => setLoading(false));
  }, [resultId, navigate]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading result...</div>;
  }
  if (!data) return null;

  const { result, questions } = data;
  const pct = result.total_marks > 0 ? Math.round((result.score / result.total_marks) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        {/* Summary Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">{result.subject}</div>
            <h1 className="font-display text-2xl font-bold">{result.exam_title}</h1>
            <p className="text-xs text-slate-500">
              Student: {result.username} • {result.submitted_at}
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">Tab Switches: {result.tab_switches || 0}</span>
              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">Fullscreen Exits: {result.fullscreen_exits || 0}</span>
              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">Copy Attempts: {result.copy_attempts || 0}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-3xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {result.score} / {result.total_marks || '-'}
              </div>
              <div className="text-xs text-slate-500">{pct}% Score</div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        {/* Question-by-Question Review */}
        <div className="space-y-4">
          <h2 className="font-display font-semibold text-lg">Answer Key &amp; Review</h2>
          {questions.map((q, idx) => (
            <div key={q.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-500">
                  Question {idx + 1} • {q.section_name ? `${q.section_name} • ` : ''}{q.marks} Marks ({q.qtype?.toUpperCase()})
                </span>
                {q.qtype === 'mcq' ? (
                  q.is_correct ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                      <CheckCircle2 className="w-4 h-4" /> Correct (+{q.marks})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                      <XCircle className="w-4 h-4" /> Incorrect (0)
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                    <HelpCircle className="w-4 h-4" />
                    {q.awarded_marks !== null && q.awarded_marks !== undefined ? `Graded: ${q.awarded_marks}/${q.marks}` : 'Pending Teacher Grade'}
                  </span>
                )}
              </div>

              <p className="text-sm font-medium">{q.question}</p>
              {q.image_url && <img src={q.image_url} alt="Question diagram" className="max-h-48 rounded-xl border border-slate-200" />}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-slate-500 mb-0.5">Your Answer</div>
                  <div className="font-semibold whitespace-pre-wrap">{q.student_answer || 'Not answered'}</div>
                </div>
                {q.qtype === 'mcq' && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
                    <div className="text-emerald-600 dark:text-emerald-400 mb-0.5">Correct Answer</div>
                    <div className="font-semibold text-emerald-700 dark:text-emerald-300">{q.answer}</div>
                  </div>
                )}
              </div>

              {q.explanation && (
                <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-semibold">Model Solution / Explanation: </span>{q.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
