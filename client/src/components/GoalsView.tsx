import React, { useState } from 'react';
import { CheckCircle2, Clock, Plus, Target, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';
import { AuthUser, Goal, StudentSummary } from '../types';
import { Modal, ProgressBar } from './ui';

export function GoalsView({
  user,
  goals,
  students,
  onRefresh,
}: {
  user: AuthUser;
  goals: Goal[];
  students: StudentSummary[];
  onRefresh: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [open, setOpen] = useState(false);

  const [studentId, setStudentId] = useState<number>(user.role === 'student' ? user.id : students[0]?.id || 0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Goal['category']>('Academic');
  const [priority, setPriority] = useState<Goal['priority']>('Medium');
  const [dueDate, setDueDate] = useState('');

  const filtered = goals.filter((g) => statusFilter === 'ALL' || g.status === statusFilter);

  const createGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = user.role === 'student' ? user.id : studentId || students[0]?.id;
    await apiFetch('/goals', {
      method: 'POST',
      body: JSON.stringify({
        student_id: targetId,
        title,
        description,
        category,
        priority,
        due_date: dueDate,
      }),
    });
    setOpen(false);
    setTitle('');
    setDescription('');
    setDueDate('');
    onRefresh();
  };

  const updateProgress = async (goal: Goal, progressPct: number) => {
    const status: Goal['status'] = progressPct === 100 ? 'Completed' : progressPct > 0 ? 'In Progress' : 'Pending';
    await apiFetch(`/goals/${goal.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ progress_pct: progressPct, status }),
    });
    onRefresh();
  };

  const deleteGoal = async (id: number) => {
    await apiFetch(`/goals/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Academic & Career Goal Management</h1>
          <p className="text-sm text-slate-500">Assign action plans, set deadlines, and track milestone completion.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
          <button
            onClick={() => {
              if (user.role !== 'student' && !studentId && students[0]) setStudentId(students[0].id);
              setOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm shadow-indigo-500/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Goal
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((g) => (
          <div key={g.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    {g.category}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                      g.priority === 'High'
                        ? 'bg-rose-50 text-rose-700'
                        : g.priority === 'Medium'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {g.priority}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                      g.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : g.status === 'In Progress'
                        ? 'bg-sky-50 text-sky-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {g.status}
                  </span>
                </div>
                <button
                  onClick={() => deleteGoal(g.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                  title="Delete goal"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <h3 className="text-base font-semibold text-slate-900 mt-2.5 flex items-center gap-2">
                {g.status === 'Completed' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Target className="w-4 h-4 text-indigo-600 shrink-0" />
                )}
                {g.title}
              </h3>
              {g.description && <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{g.description}</p>}
              {user.role !== 'student' && (
                <p className="text-xs text-slate-500 mt-2">
                  Student: <strong className="text-slate-700">{g.student_name}</strong> ({g.roll_number})
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">Progress: {g.progress_pct}%</span>
                {g.due_date && (
                  <span className="text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Due {g.due_date}
                  </span>
                )}
              </div>
              <ProgressBar value={g.progress_pct} color={g.status === 'Completed' ? 'emerald' : 'indigo'} />
              <div className="flex items-center justify-between gap-2 pt-1">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={g.progress_pct}
                  onChange={(e) => updateProgress(g, Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
                {g.status !== 'Completed' && (
                  <button
                    onClick={() => updateProgress(g, 100)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shrink-0"
                  >
                    Mark Done
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No goals found in this view.
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Assign New Goal / Milestone">
        <form onSubmit={createGoal} className="space-y-4">
          {user.role !== 'student' && (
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
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Goal Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete NPTEL Python Certification"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description / Milestones</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Specific steps or measurable outcome..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Goal['category'])}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option>Academic</option>
                <option>Technical Skill</option>
                <option>Career</option>
                <option>Personal Development</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Goal['priority'])}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm text-slate-600">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
              Create Goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
