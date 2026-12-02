import express from 'express';
import { db, initials } from '../db.js';
import { hashPassword, requireAuth, requireRole } from '../auth.js';

const router = express.Router();

// Public mentor showcase for landing page (no sensitive fields)
router.get('/public-mentors', (_req, res) => {
  const mentors = db.prepare(`
    SELECT u.id, u.name, u.department, u.avatar_initials, u.photo_url,
           mp.designation, mp.specialization
    FROM users u
    LEFT JOIN mentor_profiles mp ON mp.user_id = u.id
    WHERE u.role = 'mentor'
    ORDER BY u.id ASC
    LIMIT 6
  `).all();
  res.json(mentors);
});

// List mentors (available to admin and authenticated users for directory/display)
router.get('/mentors', requireAuth, (_req, res) => {
  const mentors = db.prepare(`
    SELECT u.id, u.name, u.email, u.department, u.phone, u.avatar_initials, u.photo_url,
           mp.designation, mp.specialization, mp.office_hours, mp.max_mentees,
           (SELECT COUNT(*) FROM student_profiles sp WHERE sp.mentor_id = u.id) AS assigned_count
    FROM users u
    LEFT JOIN mentor_profiles mp ON mp.user_id = u.id
    WHERE u.role = 'mentor'
    ORDER BY u.name ASC
  `).all();
  res.json(mentors);
});

// Admin: list all users
router.get('/', requireAuth, requireRole('admin'), (_req, res) => {
  const users = db.prepare(`
    SELECT u.id, u.name, u.email, u.role, u.department, u.phone, u.avatar_initials, u.photo_url, u.created_at,
           sp.roll_number, sp.semester, sp.cgpa, sp.attendance_pct, sp.mentor_id,
           m.name AS mentor_name,
           mp.designation, mp.specialization
    FROM users u
    LEFT JOIN student_profiles sp ON sp.user_id = u.id
    LEFT JOIN users m ON m.id = sp.mentor_id
    LEFT JOIN mentor_profiles mp ON mp.user_id = u.id
    ORDER BY CASE u.role WHEN 'admin' THEN 1 WHEN 'mentor' THEN 2 ELSE 3 END, u.name ASC
  `).all();
  res.json(users);
});

// Admin: create user
router.post('/', requireAuth, requireRole('admin'), (req, res) => {
  const {
    name,
    email,
    password,
    role,
    department = 'Computer Science',
    phone = '',
    roll_number,
    semester = 5,
    mentor_id = null,
    designation = 'Assistant Professor',
    specialization = 'Academic Advising',
    office_hours = 'Mon & Wed 2:00 PM - 4:00 PM',
    photo_url = '',
  } = req.body || {};

  if (!name || !email || !password || !['admin', 'mentor', 'student'].includes(role)) {
    return res.status(400).json({ error: 'Valid name, email, password, and role (admin, mentor, student) are required' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email.trim());
  if (existing) {
    return res.status(409).json({ error: 'Email already exists' });
  }

  const info = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, department, phone, avatar_initials, photo_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name.trim(), email.trim(), hashPassword(password), role, department, phone, initials(name), photo_url || '');

  const userId = Number(info.lastInsertRowid);

  if (role === 'mentor') {
    db.prepare(`
      INSERT INTO mentor_profiles (user_id, designation, specialization, office_hours, max_mentees)
      VALUES (?, ?, ?, ?, 15)
    `).run(userId, designation, specialization, office_hours);
  } else if (role === 'student') {
    const roll = roll_number?.trim() || `STU${new Date().getFullYear().toString().slice(-2)}${100 + userId}`;
    db.prepare(`
      INSERT INTO student_profiles (user_id, roll_number, department, semester, cgpa, attendance_pct, mentor_id)
      VALUES (?, ?, ?, ?, 7.5, 85, ?)
    `).run(userId, roll, department, Number(semester) || 5, mentor_id ? Number(mentor_id) : null);
  }

  res.status(201).json({ id: userId, message: 'User created successfully' });
});

// Admin: assign mentor to student
router.patch('/:studentId/assign-mentor', requireAuth, requireRole('admin'), (req, res) => {
  const studentId = Number(req.params.studentId);
  const { mentor_id } = req.body || {};
  const student = db.prepare('SELECT user_id FROM student_profiles WHERE user_id = ?').get(studentId);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  if (mentor_id !== null && mentor_id !== undefined && mentor_id !== '') {
    const mentor = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'mentor'").get(Number(mentor_id));
    if (!mentor) return res.status(404).json({ error: 'Selected mentor not found' });
    db.prepare('UPDATE student_profiles SET mentor_id = ? WHERE user_id = ?').run(Number(mentor_id), studentId);
  } else {
    db.prepare('UPDATE student_profiles SET mentor_id = NULL WHERE user_id = ?').run(studentId);
  }

  res.json({ ok: true });
});

// Upload/update user or mentor photo (Admin can update anyone; mentor/user can update self)
router.patch('/:id/photo', requireAuth, (req, res) => {
  const targetId = Number(req.params.id);
  if (req.user.role !== 'admin' && req.user.id !== targetId) {
    return res.status(403).json({ error: 'You can only update your own photo' });
  }
  const { photo_url } = req.body || {};
  if (typeof photo_url !== 'string') {
    return res.status(400).json({ error: 'Valid photo_url string is required' });
  }
  const result = db.prepare('UPDATE users SET photo_url = ? WHERE id = ?').run(photo_url, targetId);
  if (result.changes === 0) return res.status(404).json({ error: 'User not found' });
  res.json({ ok: true, photo_url });
});

// Admin: delete user (cannot delete self)
router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own active admin account' });
  }
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
  if (result.changes === 0) return res.status(404).json({ error: 'User not found' });
  res.json({ ok: true });
});

export default router;
