import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Briefcase,
  Check,
  Edit3,
  Plus,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { apiFetch } from '../api';
import { AuthUser, Student360, StudentSummary } from '../types';
import { Modal, ProgressBar, RiskBadge } from './ui';

export function StudentDirectoryView({
  user,
  students,
  selectedStudentId,
  onSelectStudent,
  onRefresh,
}: {
  user: AuthUser;
  students: StudentSummary[];
  selectedStudentId: number | null;
  onSelectStudent: (id: number | null) => void;
  onRefresh: () => void;
}) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [detail, setDetail] = useState<Student360 | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Edit profile state
  const [editOpen, setEditOpen] = useState(false);
  const [skillsText, setSkillsText] = useState('');
  const [interestsText, setInterestsText] = useState('');
  const [achievementsText, setAchievementsText] = useState('');
  const [careerGoals, setCareerGoals] = useState('');
  const [bio, setBio] = useState('');

  // Add academic record state
  const [acadOpen, setAcadOpen] = useState(false);
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [internalMarks, setInternalMarks] = useState(32);
  const [externalMarks, setExternalMarks] = useState(48);
  const [subAttendance, setSubAttendance] = useState(86);

  const effectiveId = user.role === 'student' ? user.id : selectedStudentId;

  const loadDetail = async (id: number) => {
    setLoadingDetail(true);
    try {
      const data = await apiFetch<Student360>(`/students/${id}`);
      setDetail(data);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (effectiveId) {
      loadDetail(effectiveId);
    } else {
      setDetail(null);
    }
  }, [effectiveId]);

  const openEditModal = () => {
    if (!detail) return;
    setSkillsText(detail.profile.skills.join(', '));
    setInterestsText(detail.profile.interests.join(', '));
    setAchievementsText(detail.profile.achievements.join('\n'));
    setCareerGoals(detail.profile.career_goals || '');
    setBio(detail.profile.bio || '');
    setEditOpen(true);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    await apiFetch(`/students/${detail.profile.id}/profile`, {
      method: 'PUT',
      body: JSON.stringify({
        skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        interests: interestsText.split(',').map((s) => s.trim()).filter(Boolean),
        achievements: achievementsText.split('\n').map((s) => s.trim()).filter(Boolean),
        career_goals: careerGoals,
        bio,
      }),
    });
    setEditOpen(false);
    await loadDetail(detail.profile.id);
    onRefresh();
  };

  const saveAcademic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    await apiFetch(`/students/${detail.profile.id}/academics`, {
      method: 'POST',
      body: JSON.stringify({
        semester: detail.profile.semester,
        subject_code: subCode,
        subject_name: subName,
        internal_marks: Number(internalMarks),
        external_marks: Number(externalMarks),
        attendance_pct: Number(subAttendance),
      }),
    });
    setAcadOpen(false);
    setSubCode('');
    setSubName('');
    await loadDetail(detail.profile.id);
    onRefresh();
  };

  if (effectiveId && detail) {
    const p = detail.profile;
    return (
      <div className="space-y-6">
        {user.role !== 'student' && (
          <button
            onClick={() => onSelectStudent(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Student Directory
          </button>
        )}

        {/* Profile Header Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
                {p.avatar_initials}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold text-slate-900">{p.name}</h2>
                  <RiskBadge level={p.risk_level} />
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  {p.roll_number} • {p.department} • Semester {p.semester} ({p.batch})
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Email: {p.email} • Assigned Mentor: <strong className="text-slate-700">{p.mentor_name || 'Unassigned'}</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={openEditModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="w-4 h-4" />
                Edit Profile
              </button>
            </div>
          </div>

          {p.risk_factors.length > 0 && (
            <div className="mt-4 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900">
              <strong className="font-semibold">Monitoring Indicators:</strong> {p.risk_factors.join(' ')}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">CGPA</p>
              <p className="text-xl font-bold text-slate-900">{p.cgpa.toFixed(2)} / 10</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Attendance</p>
              <p className={`text-xl font-bold ${p.attendance_pct < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {p.attendance_pct}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Mentoring Sessions</p>
              <p className="text-xl font-bold text-slate-900">{detail.meetings.length}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Goals Completed</p>
              <p className="text-xl font-bold text-slate-900">
                {detail.goals.filter((g) => g.status === 'Completed').length} / {detail.goals.length}
              </p>
            </div>
          </div>
        </div>

        {/* Skills, Interests, Career & Achievements */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-indigo-600" /> Skills & Interests
            </h3>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">Technical & Core Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {p.skills.map((sk) => (
                  <span key={sk} className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-medium">
                    {sk}
                  </span>
                ))}
                {p.skills.length === 0 && <span className="text-xs text-slate-400">No skills added yet</span>}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">Areas of Interest</p>
              <div className="flex flex-wrap gap-1.5">
                {p.interests.map((int) => (
                  <span key={int} className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 text-xs font-medium">
                    {int}
                  </span>
                ))}
                {p.interests.length === 0 && <span className="text-xs text-slate-400">No interests added yet</span>}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-600" /> Career Goals & Bio
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">{p.career_goals || 'No career statement added yet.'}</p>
            {p.bio && <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">{p.bio}</p>}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" /> Achievements
            </h3>
            <ul className="space-y-2">
              {p.achievements.map((a, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <Check className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                  <span>{a}</span>
                </li>
              ))}
              {p.achievements.length === 0 && <li className="text-xs text-slate-400">No achievements logged yet.</li>}
            </ul>
          </div>
        </div>

        {/* Academic Marks & Attendance Table */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600" /> Subject Marks & Attendance Tracker
            </h3>
            {user.role !== 'student' && (
              <button
                onClick={() => setAcadOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" /> Add / Update Subject
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Code</th>
                  <th className="py-2.5 pr-4">Subject</th>
                  <th className="py-2.5 pr-4">Internal</th>
                  <th className="py-2.5 pr-4">External</th>
                  <th className="py-2.5 pr-4">Total (%)</th>
                  <th className="py-2.5 pr-4">Attendance</th>
                  <th className="py-2.5">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {detail.academics.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">{a.subject_code}</td>
                    <td className="py-3 pr-4 font-medium text-slate-900">{a.subject_name}</td>
                    <td className="py-3 pr-4 text-slate-600">{a.internal_marks}</td>
                    <td className="py-3 pr-4 text-slate-600">{a.external_marks}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800 w-9">{a.total_marks}%</span>
                        <div className="w-20">
                          <ProgressBar value={a.total_marks} color={a.total_marks < 55 ? 'rose' : 'indigo'} />
                        </div>
                      </div>
                    </td>
                    <td className={`py-3 pr-4 font-medium ${a.attendance_pct < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {a.attendance_pct}%
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-semibold">{a.grade}</span>
                    </td>
                  </tr>
                ))}
                {detail.academics.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-400">
                      No subject marks recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mentorship History */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Mentorship Discussion History</h3>
          <div className="space-y-4">
            {detail.meetings.map((m) => (
              <div key={m.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-xs font-medium">{m.meeting_type}</span>
                    <span className="text-sm font-semibold text-slate-900">{m.title}</span>
                  </div>
                  <span className="text-xs text-slate-500">{m.meeting_date}</span>
                </div>
                <p className="text-sm text-slate-700 mt-2">{m.discussion_summary}</p>
                {m.mentor_observations && (
                  <p className="text-xs text-slate-500 mt-2">
                    <strong>Mentor Observations:</strong> {m.mentor_observations}
                  </p>
                )}
                {m.action_items.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {m.action_items.map((item, idx) => (
                      <span key={idx} className="text-xs px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
                        • {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {detail.meetings.length === 0 && <p className="text-sm text-slate-500">No mentoring sessions recorded yet.</p>}
          </div>
        </div>

        {/* Edit Profile Modal */}
        <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Update Student Profile">
          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Skills (comma separated)</label>
              <input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Interests (comma separated)</label>
              <input
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Career Goals</label>
              <textarea
                rows={2}
                value={careerGoals}
                onChange={(e) => setCareerGoals(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Achievements (one per line)</label>
              <textarea
                rows={3}
                value={achievementsText}
                onChange={(e) => setAchievementsText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bio / Notes</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditOpen(false)} className="px-4 py-2 text-sm text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
                Save Changes
              </button>
            </div>
          </form>
        </Modal>

        {/* Add Academic Record Modal */}
        <Modal open={acadOpen} onClose={() => setAcadOpen(false)} title="Add or Update Subject Marks & Attendance">
          <form onSubmit={saveAcademic} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subject Code</label>
                <input
                  required
                  value={subCode}
                  onChange={(e) => setSubCode(e.target.value)}
                  placeholder="e.g., CS506"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subject Name</label>
                <input
                  required
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="e.g., Machine Learning"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Internal (40)</label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={internalMarks}
                  onChange={(e) => setInternalMarks(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">External (60)</label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={externalMarks}
                  onChange={(e) => setExternalMarks(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Attendance %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={subAttendance}
                  onChange={(e) => setSubAttendance(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAcadOpen(false)} className="px-4 py-2 text-sm text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
                Save Record
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (loadingDetail && effectiveId) {
    return <div className="p-12 text-center text-slate-500">Loading student profile...</div>;
  }

  // Directory Grid (for Admin & Mentor)
  const filtered = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.roll_number.toLowerCase().includes(search.toLowerCase()) ||
      s.department.toLowerCase().includes(search.toLowerCase());
    const matchesRisk = riskFilter === 'ALL' || s.risk_level === riskFilter;
    return matchesSearch && matchesRisk;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {user.role === 'admin' ? 'All Student Profiles' : 'My Assigned Mentees'}
          </h1>
          <p className="text-sm text-slate-500">Select any student to view academic records, skills, goals & mentorship history.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, roll no..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="High">At Risk</option>
            <option value="Moderate">Needs Attention</option>
            <option value="Low">On Track</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((s) => (
          <div
            key={s.id}
            onClick={() => onSelectStudent(s.id)}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold text-sm flex items-center justify-center shadow-xs">
                    {s.avatar_initials}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">{s.name}</h3>
                    <p className="text-xs text-slate-500">
                      {s.roll_number} • Sem {s.semester}
                    </p>
                  </div>
                </div>
                <RiskBadge level={s.risk_level} />
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4 p-3 rounded-xl bg-slate-50 text-center">
                <div>
                  <p className="text-[11px] text-slate-500">CGPA</p>
                  <p className="text-sm font-bold text-slate-900">{s.cgpa.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Attendance</p>
                  <p className={`text-sm font-bold ${s.attendance_pct < 75 ? 'text-rose-600' : 'text-slate-900'}`}>
                    {s.attendance_pct}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Open Goals</p>
                  <p className="text-sm font-bold text-slate-900">{s.pending_goals}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 mt-3">
                {s.skills.slice(0, 3).map((sk) => (
                  <span key={sk} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                    {sk}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Mentor: {s.mentor_name || 'Unassigned'}</span>
              <span className="text-indigo-600 font-medium">Open 360° →</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
