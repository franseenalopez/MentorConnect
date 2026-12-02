import React, { useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';
import { AuthUser, Meeting, StudentSummary } from '../types';
import { Modal } from './ui';

export function MeetingsView({
  user,
  meetings,
  students,
  onRefresh,
}: {
  user: AuthUser;
  meetings: Meeting[];
  students: StudentSummary[];
  onRefresh: () => void;
}) {
  const [filterStudent, setFilterStudent] = useState<string>('ALL');
  const [open, setOpen] = useState(false);

  const [studentId, setStudentId] = useState<number>(students[0]?.id || 0);
  const [meetingDate, setMeetingDate] = useState(new Date().toISOString().slice(0, 10));
  const [meetingType, setMeetingType] = useState('Weekly Check-in');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [observations, setObservations] = useState('');
  const [actionItemsText, setActionItemsText] = useState('');
  const [moodRating, setMoodRating] = useState(4);
  const [followUpDate, setFollowUpDate] = useState('');

  const filtered = meetings.filter((m) => filterStudent === 'ALL' || m.student_id === Number(filterStudent));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = studentId || students[0]?.id;
    if (!targetId) return;
    await apiFetch('/meetings', {
      method: 'POST',
      body: JSON.stringify({
        student_id: targetId,
        meeting_date: meetingDate,
        meeting_type: meetingType,
        title,
        discussion_summary: summary,
        mentor_observations: observations,
        action_items: actionItemsText.split('\n').map((s) => s.trim()).filter(Boolean),
        mood_rating: Number(moodRating),
        follow_up_date: followUpDate,
      }),
    });
    setOpen(false);
    setTitle('');
    setSummary('');
    setObservations('');
    setActionItemsText('');
    onRefresh();
  };

  const deleteMeeting = async (id: number) => {
    await apiFetch(`/meetings/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Mentoring Discussions & Observations</h1>
          <p className="text-sm text-slate-500">
            Maintain a searchable history of weekly/monthly mentoring check-ins, mentor notes, and follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user.role !== 'student' && (
            <>
              <select
                value={filterStudent}
                onChange={(e) => setFilterStudent(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="ALL">All Students</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.roll_number})
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (!studentId && students[0]) setStudentId(students[0].id);
                  setOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm shadow-indigo-500/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Log Discussion
              </button>
            </>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((m) => (
          <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    {m.meeting_type}
                  </span>
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {m.meeting_date}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    Mood: {m.mood_rating}/5
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 mt-2">{m.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Student: <strong className="text-slate-700">{m.student_name}</strong> ({m.roll_number}) • Mentor:{' '}
                  <strong className="text-slate-700">{m.mentor_name}</strong>
                </p>
              </div>
              {user.role !== 'student' && (
                <button
                  onClick={() => deleteMeeting(m.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                  title="Delete record"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="mt-3 text-sm text-slate-700 leading-relaxed">{m.discussion_summary}</div>

            {m.mentor_observations && (
              <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700">
                <strong className="text-slate-900">Mentor Observations:</strong> {m.mentor_observations}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap gap-1.5">
                {m.action_items.map((item, idx) => (
                  <span key={idx} className="text-xs px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-100">
                    ✓ {item}
                  </span>
                ))}
              </div>
              {m.follow_up_date && (
                <span className="text-xs font-medium text-amber-700">Follow-up: {m.follow_up_date}</span>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
            No mentoring discussions match this filter yet.
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Record Mentoring Discussion">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Student</label>
              <select
                value={studentId || students[0]?.id || ''}
                onChange={(e) => setStudentId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.roll_number})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Session Type</label>
              <select
                value={meetingType}
                onChange={(e) => setMeetingType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option>Weekly Check-in</option>
                <option>Monthly Review</option>
                <option>Academic Intervention</option>
                <option>Career Counseling</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Meeting Date</label>
              <input
                type="date"
                required
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Follow-Up Date</label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Student Mood (1-5)</label>
              <select
                value={moodRating}
                onChange={(e) => setMoodRating(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value={5}>5 - Very Confident</option>
                <option value={4}>4 - Positive</option>
                <option value={3}>3 - Neutral</option>
                <option value={2}>2 - Stressed</option>
                <option value={1}>1 - Needs Urgent Support</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Session Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Mid-Sem Attendance & DSA Preparation Review"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Discussion Summary</label>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Key points discussed with the student..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mentor Observations</label>
            <textarea
              rows={2}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Behavioral, academic, or motivational observations..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Action Items (one per line)</label>
            <textarea
              rows={2}
              value={actionItemsText}
              onChange={(e) => setActionItemsText(e.target.value)}
              placeholder="Complete DBMS assignment&#10;Attend morning lectures consistently"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm text-slate-600">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
              Save Discussion
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
