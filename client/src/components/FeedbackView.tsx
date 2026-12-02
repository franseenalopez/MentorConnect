import React, { useState } from 'react';
import { HeartHandshake, Plus, Star } from 'lucide-react';
import { apiFetch } from '../api';
import { AuthUser, FeedbackItem, StudentSummary } from '../types';
import { Modal } from './ui';

export function FeedbackView({
  user,
  feedbacks,
  students,
  onRefresh,
}: {
  user: AuthUser;
  feedbacks: FeedbackItem[];
  students: StudentSummary[];
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<'Self-Assessment' | 'Session Feedback'>('Self-Assessment');
  const [helpfulness, setHelpfulness] = useState(5);
  const [confidence, setConfidence] = useState(3);
  const [stress, setStress] = useState(3);
  const [studyHours, setStudyHours] = useState(16);
  const [strengths, setStrengths] = useState('');
  const [challenges, setChallenges] = useState('');
  const [comments, setComments] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/feedback', {
      method: 'POST',
      body: JSON.stringify({
        student_id: user.role === 'student' ? user.id : students[0]?.id,
        type,
        mentor_helpfulness: helpfulness,
        confidence_level: confidence,
        stress_level: stress,
        study_hours_weekly: studyHours,
        strengths,
        challenges,
        comments,
      }),
    });
    setOpen(false);
    setStrengths('');
    setChallenges('');
    setComments('');
    onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Student Feedback & Self-Assessments</h1>
          <p className="text-sm text-slate-500">
            Track student confidence, academic stress levels, weekly study habits, and mentoring session feedback.
          </p>
        </div>

        {user.role === 'student' && (
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> Submit Self-Assessment / Feedback
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {feedbacks.map((f) => (
          <div key={f.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  f.type === 'Self-Assessment' ? 'bg-sky-50 text-sky-700' : 'bg-indigo-50 text-indigo-700'
                }`}
              >
                {f.type}
              </span>
              <span className="text-xs text-slate-400">{f.created_at.slice(0, 10)}</span>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {f.student_name} <span className="text-xs font-normal text-slate-500">({f.roll_number})</span>
              </h3>
              <p className="text-xs text-slate-500">Mentor: {f.mentor_name || 'Assigned Mentor'}</p>
            </div>

            <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-slate-50 text-center">
              <div>
                <p className="text-[11px] text-slate-500">Helpfulness</p>
                <p className="text-sm font-bold text-indigo-600 flex items-center justify-center gap-0.5">
                  {f.mentor_helpfulness} <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Confidence</p>
                <p className="text-sm font-bold text-slate-800">{f.confidence_level}/5</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Stress</p>
                <p className={`text-sm font-bold ${f.stress_level >= 4 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {f.stress_level}/5
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Study/Wk</p>
                <p className="text-sm font-bold text-slate-800">{f.study_hours_weekly}h</p>
              </div>
            </div>

            {f.strengths && (
              <p className="text-xs text-slate-700">
                <strong className="text-emerald-700">Strengths:</strong> {f.strengths}
              </p>
            )}
            {f.challenges && (
              <p className="text-xs text-slate-700">
                <strong className="text-amber-700">Challenges:</strong> {f.challenges}
              </p>
            )}
            {f.comments && (
              <p className="text-xs text-slate-600 italic border-t border-slate-100 pt-2">“{f.comments}”</p>
            )}
          </div>
        ))}
        {feedbacks.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            <HeartHandshake className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No feedback or self-assessments submitted yet.
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Submit Self-Assessment or Mentor Feedback">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Submission Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'Self-Assessment' | 'Session Feedback')}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="Self-Assessment">Self-Assessment</option>
                <option value="Session Feedback">Session Feedback</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Weekly Study Hours</label>
              <input
                type="number"
                min={0}
                max={80}
                value={studyHours}
                onChange={(e) => setStudyHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mentor Helpfulness (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={helpfulness}
                onChange={(e) => setHelpfulness(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Confidence Level (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={confidence}
                onChange={(e) => setConfidence(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stress Level (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={stress}
                onChange={(e) => setStress(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">My Key Strengths This Month</label>
            <input
              value={strengths}
              onChange={(e) => setStrengths(e.target.value)}
              placeholder="e.g., Consistent lab work, Python coding"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Challenges / Where I Need Support</label>
            <input
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
              placeholder="e.g., Time management before internals"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Reflection & Comments for Mentor</label>
            <textarea
              rows={3}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Share honest reflections or feedback on mentoring sessions..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm text-slate-600">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
              Submit
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
