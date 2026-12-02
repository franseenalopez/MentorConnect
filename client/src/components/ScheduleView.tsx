import React, { useState } from 'react';
import { CalendarClock, Check, Clock, MapPin, Plus, RefreshCw, Trash2, Video, XCircle } from 'lucide-react';
import { apiFetch } from '../api';
import { AuthUser, ScheduledMeeting, StudentSummary } from '../types';
import { Modal } from './ui';

export function ScheduleView({
  user,
  schedules,
  students,
  onRefresh,
}: {
  user: AuthUser;
  schedules: ScheduledMeeting[];
  students: StudentSummary[];
  onRefresh: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [open, setOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<ScheduledMeeting | null>(null);
  const [error, setError] = useState('');

  // Form fields
  const [studentId, setStudentId] = useState<number>(students[0]?.id || 0);
  const [scheduledDate, setScheduledDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [scheduledTime, setScheduledTime] = useState('15:00');
  const [duration, setDuration] = useState(30);
  const [mode, setMode] = useState<'In-Person' | 'Online'>('In-Person');
  const [locationOrLink, setLocationOrLink] = useState('');
  const [meetingType, setMeetingType] = useState('Weekly Check-in');
  const [agenda, setAgenda] = useState('');

  const myStudent = user.role === 'student' ? students[0] : null;
  const filtered = schedules.filter((s) => statusFilter === 'ALL' || s.status === statusFilter);

  const upcomingCount = schedules.filter((s) => s.status === 'Confirmed' || s.status === 'Rescheduled').length;
  const requestedCount = schedules.filter((s) => s.status === 'Requested').length;
  const completedCount = schedules.filter((s) => s.status === 'Completed').length;

  const openCreateModal = () => {
    setError('');
    setRescheduleTarget(null);
    if (user.role !== 'student' && !studentId && students[0]) {
      setStudentId(students[0].id);
    }
    setOpen(true);
  };

  const openRescheduleModal = (item: ScheduledMeeting) => {
    setError('');
    setRescheduleTarget(item);
    setScheduledDate(item.scheduled_date);
    setScheduledTime(item.scheduled_time);
    setDuration(item.duration_minutes);
    setMode(item.meeting_mode);
    setLocationOrLink(item.location_or_link);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (rescheduleTarget) {
        await apiFetch(`/schedules/${rescheduleTarget.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: 'Rescheduled',
            scheduled_date: scheduledDate,
            scheduled_time: scheduledTime,
            duration_minutes: duration,
            meeting_mode: mode,
            location_or_link: locationOrLink,
          }),
        });
      } else {
        await apiFetch('/schedules', {
          method: 'POST',
          body: JSON.stringify({
            student_id: user.role === 'student' ? user.id : studentId || students[0]?.id,
            scheduled_date: scheduledDate,
            scheduled_time: scheduledTime,
            duration_minutes: duration,
            meeting_mode: mode,
            location_or_link: locationOrLink,
            meeting_type: meetingType,
            agenda,
          }),
        });
      }
      setOpen(false);
      setAgenda('');
      setLocationOrLink('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save meeting schedule');
    }
  };

  const updateStatus = async (id: number, status: ScheduledMeeting['status']) => {
    await apiFetch(`/schedules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    onRefresh();
  };

  const deleteSchedule = async (id: number) => {
    await apiFetch(`/schedules/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  const statusBadge = (status: ScheduledMeeting['status']) => {
    const map: Record<ScheduledMeeting['status'], string> = {
      Requested: 'bg-amber-50 text-amber-700 border-amber-200',
      Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Rescheduled: 'bg-sky-50 text-sky-700 border-sky-200',
      Completed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      Cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
    };
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${map[status]}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Student Meeting Schedule</h1>
          <p className="text-sm text-slate-500">
            {user.role === 'student'
              ? 'Book mentoring slots with your faculty mentor and track upcoming appointments.'
              : 'Manage upcoming mentoring appointments, approve student requests, and reschedule slots.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          >
            <option value="ALL">All Appointments</option>
            <option value="Requested">Requested</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Rescheduled">Rescheduled</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <button
            onClick={openCreateModal}
            disabled={user.role === 'student' && !myStudent?.mentor_id}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm shadow-indigo-500/20 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {user.role === 'student' ? 'Request Meeting' : 'Schedule Meeting'}
          </button>
        </div>
      </div>

      {/* Student Mentor Assignment Notice */}
      {user.role === 'student' && myStudent && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Your Assigned Faculty Mentor</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {myStudent.mentor_name || 'No mentor assigned yet — contact Admin'}
            </p>
          </div>
          {!myStudent.mentor_id && (
            <span className="text-xs px-3 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
              Mentor assignment required before booking
            </span>
          )}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="relative overflow-hidden bg-gradient-to-br from-white to-emerald-50/70 rounded-2xl border border-emerald-100 p-4 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Upcoming Confirmed</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{upcomingCount}</p>
        </div>
        <div className="relative overflow-hidden bg-gradient-to-br from-white to-amber-50/70 rounded-2xl border border-amber-100 p-4 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending Requests</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{requestedCount}</p>
        </div>
        <div className="relative overflow-hidden bg-gradient-to-br from-white to-indigo-50/70 rounded-2xl border border-indigo-100 p-4 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-500" />
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Completed Sessions</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">{completedCount}</p>
        </div>
      </div>

      {/* Schedule List */}
      <div className="space-y-3.5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {statusBadge(item.status)}
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
                  {item.meeting_type}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <CalendarClock className="w-3.5 h-3.5 text-indigo-600" />
                  {item.scheduled_date} at {item.scheduled_time}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="w-3.5 h-3.5" /> {item.duration_minutes} mins
                </span>
              </div>

              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {user.role === 'student'
                    ? `Mentoring Session with ${item.mentor_name}`
                    : `${item.student_name} (${item.roll_number || 'Student'}) ↔ ${item.mentor_name}`}
                </h3>
                {item.agenda && <p className="text-sm text-slate-600 mt-1">{item.agenda}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  {item.meeting_mode === 'Online' ? (
                    <Video className="w-3.5 h-3.5 text-sky-600" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  {item.meeting_mode}
                  {item.location_or_link ? `: ${item.location_or_link}` : ''}
                </span>
                <span>Requested by: {item.requested_by}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {user.role !== 'student' && item.status === 'Requested' && (
                <button
                  onClick={() => updateStatus(item.id, 'Confirmed')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                >
                  <Check className="w-3.5 h-3.5" /> Confirm
                </button>
              )}

              {user.role !== 'student' && (item.status === 'Confirmed' || item.status === 'Rescheduled') && (
                <button
                  onClick={() => updateStatus(item.id, 'Completed')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium"
                >
                  <Check className="w-3.5 h-3.5" /> Mark Completed
                </button>
              )}

              {item.status !== 'Completed' && item.status !== 'Cancelled' && (
                <>
                  <button
                    onClick={() => openRescheduleModal(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reschedule
                  </button>
                  <button
                    onClick={() => updateStatus(item.id, 'Cancelled')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-medium"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel
                  </button>
                </>
              )}

              <button
                onClick={() => deleteSchedule(item.id)}
                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                title="Delete appointment"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            <CalendarClock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No scheduled meetings found. Click "{user.role === 'student' ? 'Request Meeting' : 'Schedule Meeting'}" to create one.
          </div>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={
          rescheduleTarget
            ? 'Reschedule Meeting Slot'
            : user.role === 'student'
            ? 'Request Mentoring Meeting'
            : 'Schedule Student Meeting'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>}

          {!rescheduleTarget && user.role !== 'student' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Student</label>
              <select
                required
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
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Time</label>
              <input
                type="time"
                required
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Duration (mins)</label>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value={15}>15 mins</option>
                <option value={30}>30 mins</option>
                <option value={45}>45 mins</option>
                <option value={60}>60 mins</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Meeting Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'In-Person' | 'Online')}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="In-Person">In-Person</option>
                <option value="Online">Online</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {mode === 'Online' ? 'Meeting Link' : 'Cabin / Room'}
              </label>
              <input
                value={locationOrLink}
                onChange={(e) => setLocationOrLink(e.target.value)}
                placeholder={mode === 'Online' ? 'https://meet.google.com/...' : 'e.g., CS Dept Room 304'}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          {!rescheduleTarget && (
            <>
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
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Agenda / Topics to Discuss</label>
                <textarea
                  rows={2}
                  value={agenda}
                  onChange={(e) => setAgenda(e.target.value)}
                  placeholder="What would you like to discuss in this session?"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm text-slate-600">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
              {rescheduleTarget ? 'Save New Slot' : user.role === 'student' ? 'Send Request' : 'Confirm Schedule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
