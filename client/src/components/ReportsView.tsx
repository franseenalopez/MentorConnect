import React, { useEffect, useState } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import { apiFetch } from '../api';
import { AnalyticsOverview, AuthUser, StudentSummary } from '../types';
import { ProgressBar, RiskBadge } from './ui';

interface StudentReportPayload {
  generatedAt: string;
  mentor: { name: string; email: string; designation: string; office_hours: string } | null;
  risk: { riskLevel: string; factors: string[] };
  student: StudentSummary & { bio?: string };
  academics: { subject_code: string; subject_name: string; total_marks: number; attendance_pct: number; grade: string }[];
  meetings: { meeting_date: string; meeting_type: string; title: string; discussion_summary: string; action_items: string[] }[];
  goals: { title: string; category: string; status: string; progress_pct: number; due_date: string }[];
}

export function ReportsView({
  user,
  analytics,
  students,
}: {
  user: AuthUser;
  analytics: AnalyticsOverview | null;
  students: StudentSummary[];
}) {
  const [selectedId, setSelectedId] = useState<number>(user.role === 'student' ? user.id : students[0]?.id || 0);
  const [report, setReport] = useState<StudentReportPayload | null>(null);

  useEffect(() => {
    const id = user.role === 'student' ? user.id : selectedId || students[0]?.id;
    if (!id) return;
    apiFetch<StudentReportPayload>(`/reports/student/${id}`).then(setReport).catch(() => setReport(null));
  }, [user.id, user.role, selectedId, students]);

  const exportCsv = () => {
    if (!analytics) return;
    const header = 'Roll Number,Name,Department,Semester,CGPA,Attendance %,Risk Level\n';
    const rows = analytics.studentSummaries
      .map((s) => `${s.roll_number},"${s.name}","${s.department}",${s.semester},${s.cgpa},${s.attendance_pct},${s.risk_level}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mentorconnect-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reports & Cohort Analytics</h1>
          <p className="text-sm text-slate-500">
            Analyze cohort academic health and generate printable student mentorship progress reports.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {analytics && (
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
          >
            <Printer className="w-4 h-4" /> Print / Save PDF Report
          </button>
        </div>
      </div>

      {/* Cohort Analytics Charts */}
      {analytics && user.role !== 'student' && (
        <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" /> Student Risk Distribution
            </h2>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-emerald-700">On Track (Low Risk)</span>
                  <span>{analytics.riskDistribution.low} students</span>
                </div>
                <ProgressBar
                  value={analytics.totalStudents ? (analytics.riskDistribution.low / analytics.totalStudents) * 100 : 0}
                  color="emerald"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-amber-700">Needs Attention (Moderate)</span>
                  <span>{analytics.riskDistribution.moderate} students</span>
                </div>
                <ProgressBar
                  value={analytics.totalStudents ? (analytics.riskDistribution.moderate / analytics.totalStudents) * 100 : 0}
                  color="amber"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-rose-700">At Risk (Immediate Intervention)</span>
                  <span>{analytics.riskDistribution.high} students</span>
                </div>
                <ProgressBar
                  value={analytics.totalStudents ? (analytics.riskDistribution.high / analytics.totalStudents) * 100 : 0}
                  color="rose"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Department Performance Summary</h2>
            <div className="space-y-3">
              {analytics.departmentStats.map((d) => (
                <div key={d.department} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{d.department}</p>
                    <p className="text-xs text-slate-500">{d.students} students tracked</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-indigo-700">Avg CGPA: {d.avgCgpa}</p>
                    <p className="text-xs text-slate-600">Avg Attendance: {d.avgAttendance}%</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Individual Student Progress Report */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-xs print-container">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Individual Student Progress Report</h2>
          {user.role !== 'student' && (
            <select
              value={selectedId || students[0]?.id || ''}
              onChange={(e) => setSelectedId(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.roll_number})
                </option>
              ))}
            </select>
          )}
        </div>

        {report ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  MentorConnect Official Mentorship Progress Report
                </p>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">{report.student.name}</h3>
                <p className="text-sm text-slate-600">
                  Roll No: {report.student.roll_number} • {report.student.department} • Semester {report.student.semester}
                </p>
              </div>
              <div className="text-right">
                <RiskBadge level={report.risk.riskLevel} />
                <p className="text-xs text-slate-500 mt-1.5">
                  Mentor: {report.mentor ? `${report.mentor.name} (${report.mentor.designation})` : 'Unassigned'}
                </p>
                <p className="text-[11px] text-slate-400">Generated: {new Date(report.generatedAt).toLocaleDateString()}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500">CGPA</p>
                <p className="text-lg font-bold text-slate-900">{report.student.cgpa.toFixed(2)}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500">Attendance</p>
                <p className="text-lg font-bold text-slate-900">{report.student.attendance_pct}%</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500">Sessions Attended</p>
                <p className="text-lg font-bold text-slate-900">{report.meetings.length}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500">Goals Completed</p>
                <p className="text-lg font-bold text-slate-900">
                  {report.goals.filter((g) => g.status === 'Completed').length}/{report.goals.length}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-2">Subject-Wise Academic Summary</h4>
              <table className="w-full text-xs text-left border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-50 text-slate-600 uppercase">
                  <tr>
                    <th className="p-2.5">Code</th>
                    <th className="p-2.5">Subject</th>
                    <th className="p-2.5">Total Marks</th>
                    <th className="p-2.5">Attendance</th>
                    <th className="p-2.5">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.academics.map((a) => (
                    <tr key={a.subject_code}>
                      <td className="p-2.5 font-mono">{a.subject_code}</td>
                      <td className="p-2.5 font-medium">{a.subject_name}</td>
                      <td className="p-2.5">{a.total_marks}%</td>
                      <td className="p-2.5">{a.attendance_pct}%</td>
                      <td className="p-2.5 font-semibold">{a.grade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">Recent Mentoring Discussions</h4>
                <ul className="space-y-2 text-xs text-slate-700">
                  {report.meetings.slice(0, 3).map((m, i) => (
                    <li key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="font-semibold text-slate-900">
                        {m.meeting_date} — {m.title}
                      </div>
                      <p className="mt-1 text-slate-600">{m.discussion_summary}</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">Goals & Career Trajectory</h4>
                <p className="text-xs text-slate-600 mb-2">
                  <strong>Career Objective:</strong> {report.student.career_goals || 'Not specified'}
                </p>
                <ul className="space-y-2 text-xs text-slate-700">
                  {report.goals.map((g, i) => (
                    <li key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex justify-between">
                      <span>{g.title}</span>
                      <span className="font-semibold text-indigo-700">
                        {g.status} ({g.progress_pct}%)
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Select a student to preview their progress report.</p>
        )}
      </div>
    </div>
  );
}
