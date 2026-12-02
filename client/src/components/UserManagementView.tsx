import React, { useEffect, useState } from 'react';
import { Camera, Trash2, Upload, UserPlus } from 'lucide-react';
import { apiFetch } from '../api';
import { readAndResizeImage } from '../imageUtils';
import { UserRole } from '../types';
import { Modal } from './ui';

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  avatar_initials?: string;
  photo_url?: string;
  roll_number?: string;
  semester?: number;
  mentor_id?: number | null;
  mentor_name?: string | null;
  designation?: string;
}

interface MentorRow {
  id: number;
  name: string;
  department: string;
  designation: string;
  avatar_initials: string;
  photo_url?: string;
  assigned_count: number;
}

export function UserManagementView({ currentUserId, onRefresh }: { currentUserId: number; onRefresh: () => void }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [mentors, setMentors] = useState<MentorRow[]>([]);
  const [open, setOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [department, setDepartment] = useState('Computer Science');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [specialization, setSpecialization] = useState('Academic Advising');
  const [rollNumber, setRollNumber] = useState('');
  const [semester, setSemester] = useState(5);
  const [mentorId, setMentorId] = useState<string>('');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [error, setError] = useState('');

  const loadData = async () => {
    const [uList, mList] = await Promise.all([apiFetch<UserRow[]>('/users'), apiFetch<MentorRow[]>('/users/mentors')]);
    setUsers(uList);
    setMentors(mList);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleNewPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readAndResizeImage(file, 480);
    setPhotoPreview(dataUrl);
  };

  const handleExistingPhotoUpload = async (userId: number, file: File) => {
    const dataUrl = await readAndResizeImage(file, 480);
    await apiFetch(`/users/${userId}/photo`, {
      method: 'PATCH',
      body: JSON.stringify({ photo_url: dataUrl }),
    });
    await loadData();
    onRefresh();
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          department,
          designation,
          specialization,
          roll_number: rollNumber,
          semester,
          mentor_id: mentorId ? Number(mentorId) : null,
          photo_url: photoPreview,
        }),
      });
      setOpen(false);
      setName('');
      setEmail('');
      setPassword('');
      setRollNumber('');
      setPhotoPreview('');
      await loadData();
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user');
    }
  };

  const assignMentor = async (studentId: number, nextMentorId: string) => {
    await apiFetch(`/users/${studentId}/assign-mentor`, {
      method: 'PATCH',
      body: JSON.stringify({ mentor_id: nextMentorId ? Number(nextMentorId) : null }),
    });
    await loadData();
    onRefresh();
  };

  const deleteUser = async (id: number) => {
    await apiFetch(`/users/${id}`, { method: 'DELETE' });
    await loadData();
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">User Management & Mentor Assignment</h1>
          <p className="text-sm text-slate-500">
            Create Admin, Faculty Mentor, and Student accounts, upload mentor photos, and assign mentees.
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm shadow-indigo-500/20 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" /> Add User
        </button>
      </div>

      {/* Mentor Workload & Photo Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {mentors.map((m) => (
          <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {m.photo_url ? (
                <img src={m.photo_url} alt={m.name} className="w-12 h-12 rounded-2xl object-cover border border-indigo-200 shrink-0" />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {m.avatar_initials}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{m.name}</p>
                <p className="text-xs text-slate-500 truncate">
                  {m.designation} • {m.department}
                </p>
                <span className="mt-1.5 inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                  {m.assigned_count} Mentees
                </span>
              </div>
            </div>

            <label className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-semibold cursor-pointer transition-colors">
              <Camera className="w-3.5 h-3.5" />
              <span>Photo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleExistingPhotoUpload(m.id, file);
                }}
              />
            </label>
          </div>
        ))}
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Assigned Mentor</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {u.photo_url ? (
                        <img src={u.photo_url} alt={u.name} className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0" />
                      ) : (
                        <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {u.avatar_initials || u.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="font-semibold text-slate-900">
                          {u.name} {u.roll_number ? <span className="text-xs font-normal text-slate-500">({u.roll_number})</span> : null}
                        </div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        u.role === 'admin'
                          ? 'bg-purple-50 text-purple-700'
                          : u.role === 'mentor'
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{u.department}</td>
                  <td className="py-3 px-4">
                    {u.role === 'student' ? (
                      <select
                        value={u.mentor_id || ''}
                        onChange={(e) => assignMentor(u.id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="">-- Unassigned --</option>
                        {mentors.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <label className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 cursor-pointer" title="Upload photo">
                        <Upload className="w-4 h-4" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleExistingPhotoUpload(u.id, file);
                          }}
                        />
                      </label>
                      {u.id !== currentUserId && (
                        <button
                          onClick={() => deleteUser(u.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                          title="Delete user"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create New Account">
        <form onSubmit={createUser} className="space-y-4">
          {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="student">Student</option>
                <option value="mentor">Faculty Mentor</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Initial Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            {role === 'student' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Roll Number</label>
                <input
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g., CS24B145"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            )}
            {role === 'mentor' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Designation</label>
                <input
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g., Associate Professor"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            )}
          </div>

          {role === 'mentor' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Specialization</label>
                <input
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mentor Photo (Optional)</label>
                <div className="flex items-center gap-3">
                  {photoPreview && (
                    <img src={photoPreview} alt="Preview" className="w-10 h-10 rounded-xl object-cover border border-slate-200" />
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {photoPreview ? 'Change Photo' : 'Upload Photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleNewPhotoSelect} />
                  </label>
                </div>
              </div>
            </div>
          )}

          {role === 'student' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Assign Faculty Mentor</label>
                <select
                  value={mentorId}
                  onChange={(e) => setMentorId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="">-- Unassigned --</option>
                  {mentors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm text-slate-600">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
              Create User
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
