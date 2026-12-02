import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  CalendarClock,
  CheckCircle2,
  MessageSquarePlus,
  MessageSquareText,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AnalyticsOverview, AuthUser, Goal, Meeting, ScheduledMeeting, StudentSummary } from '../types';
import { ProgressBar, RiskBadge, StatCard } from './ui';

export function DashboardView({
  user,
  analytics,
  students,
  meetings,
  schedules,
  goals,
  onOpenStudent,
  onNavigate,
}: {
  user: AuthUser;
  analytics: AnalyticsOverview | null;
  students: StudentSummary[];
  meetings: Meeting[];
  schedules: ScheduledMeeting[];
  goals: Goal[];
  onOpenStudent: (studentId: number) => void;
  onNavigate: (tab: string) => void;
}) {
  const myStudent = user.role === 'student' ? students[0] : null;
  const attentionStudents = students.filter((s) => s.risk_level !== 'Low');
  const activeGoals = goals.filter((g) => g.status !== 'Completed');
  const completedGoals = goals.filter((g) => g.status === 'Completed').length;
  const inProgressGoals = goals.filter((g) => g.status === 'In Progress').length;
  const pendingGoals = goals.filter((g) => g.status === 'Pending').length;
  const goalCompletionPct = goals.length > 0 ? Math.round((completedGoals / goals.length) * 100) : 0;

  const upcomingSchedules = schedules.filter((s) => s.status === 'Confirmed' || s.status === 'Requested' || s.status === 'Rescheduled');

  // SVG Donut math for Goal Ring
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (goalCompletionPct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Navy-Teal-Sage Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0F2A3D] via-[#1C4959] to-[#138487] border border-[#138487]/30 p-6 sm:p-8 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 rounded-full bg-[#C0DE9D]/15 blur-2xl" />
        <div className="pointer-events-none absolute left-1/3 -bottom-20 w-56 h-56 rounded-full bg-[#EEB96E]/15 blur-2xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage: 'radial-gradient(#C0DE9D 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 backdrop-blur-sm text-[#C0DE9D] border border-[#C0DE9D]/30 capitalize">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C0DE9D]" />
            {user.role} Portal • {user.department}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-3 tracking-tight text-white">
            Welcome back, <span className="text-[#EEB96E]">{user.name}</span>
          </h1>
          <p className="text-sm text-slate-200/85 mt-1.5 max-w-2xl">
            {user.role === 'admin'
              ? 'Monitor institution-wide mentorship coverage, student risk alerts, and faculty engagement in real time.'
              : user.role === 'mentor'
                ? 'Track your assigned mentees, review upcoming schedules, and log mentoring discussions.'
                : 'Stay aligned with your faculty mentor, track academic progress, and complete your semester milestones.'}
          </p>
        </div>
        <div className="relative flex flex-wrap gap-2.5 shrink-0">
          {user.role !== 'student' && (
            <button
              onClick={() => onNavigate('students')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EEB96E] hover:bg-[#f3c683] text-[#0F2A3D] text-sm font-bold shadow-lg transition-all cursor-pointer"
            >
              <Users className="w-4 h-4 text-[#0F2A3D]" />
              View Students
            </button>
          )}
          <button
            onClick={() => onNavigate(user.role === 'student' ? 'schedule' : 'meetings')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-[#C0DE9D]/35 text-white text-sm font-semibold backdrop-blur-sm transition-all cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 text-[#C0DE9D]" />
            {user.role === 'student' ? 'Schedule a Meeting' : 'Log Mentoring Session'}
          </button>
        </div>
      </div>

      {/* KPI Row */}
      {user.role === 'student' && myStudent ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Current CGPA"
            value={myStudent.cgpa.toFixed(2)}
            subtext={`Semester ${myStudent.semester} • ${myStudent.roll_number}`}
            icon={<Award className="w-5 h-5" />}
            accent="indigo"
          />
          <StatCard
            label="Overall Attendance"
            value={`${myStudent.attendance_pct}%`}
            subtext={myStudent.attendance_pct < 75 ? 'Below 75% threshold' : 'Meeting attendance criteria'}
            icon={<TrendingUp className="w-5 h-5" />}
            accent={myStudent.attendance_pct < 75 ? 'rose' : 'emerald'}
          />
          <StatCard
            label="Active Goals"
            value={activeGoals.length}
            subtext={`${goalCompletionPct}% overall completion`}
            icon={<Target className="w-5 h-5" />}
            accent="amber"
          />
          <StatCard
            label="Faculty Mentor"
            value={myStudent.mentor_name || 'Unassigned'}
            subtext={`${meetings.length} sessions logged`}
            icon={<MessageSquareText className="w-5 h-5" />}
            accent="sky"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label={user.role === 'admin' ? 'Total Students' : 'Assigned Mentees'}
            value={analytics?.totalStudents ?? students.length}
            subtext={
              user.role === 'admin'
                ? `${analytics?.mentorCount ?? 0} Faculty Mentors • ${analytics?.unassignedCount ?? 0} Unassigned`
                : `Avg CGPA ${analytics?.avgCgpa ?? 0}`
            }
            icon={<Users className="w-5 h-5" />}
            accent="indigo"
          />
          <StatCard
            label="Students Needing Attention"
            value={attentionStudents.length}
            subtext={`${analytics?.riskDistribution.high ?? 0} High Risk • ${analytics?.riskDistribution.moderate ?? 0} Moderate`}
            icon={<AlertTriangle className="w-5 h-5" />}
            accent={attentionStudents.length > 0 ? 'rose' : 'emerald'}
          />
          <StatCard
            label="Mentoring Sessions"
            value={analytics?.meetingCount ?? meetings.length}
            subtext={`${upcomingSchedules.length} upcoming scheduled`}
            icon={<MessageSquareText className="w-5 h-5" />}
            accent="sky"
          />
          <StatCard
            label="Goal Completion"
            value={`${goalCompletionPct}%`}
            subtext={`${completedGoals} of ${goals.length} goals achieved`}
            icon={<CheckCircle2 className="w-5 h-5" />}
            accent="emerald"
          />
        </div>
      )}

      {/* Visual Analytics & Upcoming Schedule Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Performance & Attendance Visual Bars */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {user.role === 'student' ? 'Your Academic & Goal Snapshot' : 'Mentee Performance & Attendance Overview'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {user.role === 'student'
                  ? 'Live CGPA, attendance standing, and milestone progress'
                  : 'Quick comparison of CGPA (out of 10) and attendance percentage'}
              </p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              Analytics <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {user.role === 'student' && myStudent ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/70 to-violet-50/50 border border-indigo-100">
                <div className="flex justify-between text-xs font-semibold mb-2">
                  <span className="text-indigo-900">CGPA Score ({myStudent.cgpa.toFixed(2)} / 10)</span>
                  <span className="text-indigo-700">{Math.round(myStudent.cgpa * 10)}%</span>
                </div>
                <ProgressBar value={myStudent.cgpa * 10} color="indigo" />
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/70 to-teal-50/50 border border-emerald-100">
                <div className="flex justify-between text-xs font-semibold mb-2">
                  <span className="text-emerald-900">Attendance Standing</span>
                  <span className={myStudent.attendance_pct < 75 ? 'text-rose-600' : 'text-emerald-700'}>
                    {myStudent.attendance_pct}%
                  </span>
                </div>
                <ProgressBar value={myStudent.attendance_pct} color={myStudent.attendance_pct < 75 ? 'rose' : 'emerald'} />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {students.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  onClick={() => onOpenStudent(s.id)}
                  className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-indigo-50/40 hover:border-indigo-200/80 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {s.avatar_initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {s.name} <span className="text-xs font-normal text-slate-400">• {s.roll_number}</span>
                        </p>
                        <p className="text-[11px] text-slate-500">Sem {s.semester} • {s.department}</p>
                      </div>
                    </div>
                    <RiskBadge level={s.risk_level} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                        <span>CGPA</span>
                        <span className="text-indigo-700">{s.cgpa.toFixed(2)} / 10</span>
                      </div>
                      <ProgressBar value={s.cgpa * 10} color="indigo" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                        <span>Attendance</span>
                        <span className={s.attendance_pct < 75 ? 'text-rose-600' : 'text-emerald-700'}>
                          {s.attendance_pct}%
                        </span>
                      </div>
                      <ProgressBar value={s.attendance_pct} color={s.attendance_pct < 75 ? 'rose' : 'emerald'} />
                    </div>
                  </div>
                </div>
              ))}
              {students.length === 0 && (
                <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-sm text-slate-500">
                  No students assigned yet. Add or assign students in User Management.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Goal Completion Ring + Upcoming Schedule */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Goal Progress</h2>
              <button onClick={() => onNavigate('goals')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer">
                Manage →
              </button>
            </div>
            <div className="flex items-center gap-6">
              <div className="relative w-24 h-24 shrink-0">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                  <circle cx="48" cy="48" r={radius} stroke="#E6EFEA" strokeWidth="10" fill="none" />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    stroke="url(#goalGrad)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                  <defs>
                    <linearGradient id="goalGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#138487" />
                      <stop offset="100%" stopColor="#C0DE9D" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-extrabold text-slate-900">{goalCompletionPct}%</span>
                </div>
              </div>
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Completed
                  </span>
                  <span className="font-bold text-slate-900">{completedGoals}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-indigo-500" /> In Progress
                  </span>
                  <span className="font-bold text-slate-900">{inProgressGoals}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-amber-500" /> Pending
                  </span>
                  <span className="font-bold text-slate-900">{pendingGoals}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Upcoming Schedule</h2>
              <button onClick={() => onNavigate('schedule')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer">
                View all →
              </button>
            </div>
            <div className="space-y-3">
              {upcomingSchedules.slice(0, 3).map((sc) => (
                <div key={sc.id} className="p-3.5 rounded-xl bg-gradient-to-r from-cyan-50/70 to-indigo-50/50 border border-cyan-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-700">
                      {sc.scheduled_date} • {sc.scheduled_time}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white text-slate-700 font-semibold border border-slate-200 text-[11px]">
                      {sc.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 mt-1">
                    {user.role === 'student' ? sc.mentor_name : sc.student_name} — {sc.meeting_type}
                  </p>
                </div>
              ))}
              {upcomingSchedules.length === 0 && (
                <div className="p-5 rounded-xl bg-gradient-to-br from-slate-50 to-cyan-50/40 border border-dashed border-slate-200 text-center">
                  <CalendarClock className="w-6 h-6 text-cyan-500 mx-auto mb-1.5" />
                  <p className="text-xs text-slate-600 font-medium">No upcoming meetings scheduled.</p>
                  <button
                    onClick={() => onNavigate('schedule')}
                    className="mt-2 text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    + Schedule a meeting
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Mentoring Discussions */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">Recent Mentoring Discussions</h2>
          <button onClick={() => onNavigate('meetings')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer">
            All sessions →
          </button>
        </div>
        {meetings.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {meetings.slice(0, 4).map((m) => (
              <div key={m.id} className="p-4 rounded-xl border border-slate-100 border-l-4 border-l-indigo-500 bg-slate-50/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-indigo-600">{m.meeting_type}</span>
                  <span className="text-xs text-slate-400">{m.meeting_date}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1">{m.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {user.role === 'student' ? `Mentor: ${m.mentor_name}` : `Student: ${m.student_name}`}
                </p>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2">{m.discussion_summary}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-50/60 via-slate-50 to-cyan-50/60 border border-dashed border-indigo-200/70 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <MessageSquarePlus className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">No mentoring discussions recorded yet</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Start logging weekly or monthly check-ins to build a complete mentorship history.
                </p>
              </div>
            </div>
            {user.role !== 'student' && (
              <button
                onClick={() => onNavigate('meetings')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold shadow-sm shrink-0 cursor-pointer"
              >
                + Log First Session
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
