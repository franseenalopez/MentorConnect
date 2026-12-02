import express from 'express';
import { db, initials } from '../db.js';
import { createToken, hashPassword, requireAuth, verifyPassword } from '../auth.js';

const router = express.Router();

router.get('/setup-status', (_req, res) => {
  const row = db.prepare('SELECT COUNT(*) AS cnt FROM users').get();
  res.json({ needsSetup: row.cnt === 0 });
});

router.post('/setup-admin', (req, res) => {
  const row = db.prepare('SELECT COUNT(*) AS cnt FROM users').get();
  if (row.cnt > 0) {
    return res.status(403).json({ error: 'Initial setup has already been completed' });
  }
  const { name, email, password, department = 'Academic Affairs' } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, role, department, avatar_initials) VALUES (?, ?, ?, ?, ?, ?)')
    .run(name.trim(), email.trim(), hashPassword(password), 'admin', department.trim(), initials(name));

  const userId = Number(info.lastInsertRowid);
  const user = db.prepare('SELECT id, name, email, role, department, avatar_initials FROM users WHERE id = ?').get(userId);
  const token = createToken(user);
  res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email.trim());
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = createToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      avatar_initials: user.avatar_initials,
      photo_url: user.photo_url || '',
    },
  });
});

router.post('/register', (req, res) => {
  const { name, email, password, department = 'Computer Science', roll_number } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email.trim());
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const role = 'student';
  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, role, department, avatar_initials) VALUES (?, ?, ?, ?, ?, ?)')
    .run(name.trim(), email.trim(), hashPassword(password), role, department, initials(name));

  const userId = Number(info.lastInsertRowid);
  const generatedRoll = roll_number?.trim() || `CS26B${100 + userId}`;
  db.prepare(`
    INSERT INTO student_profiles (user_id, roll_number, department, semester, batch, cgpa, attendance_pct)
    VALUES (?, ?, ?, 1, '2026-2030', 0, 100)
  `).run(userId, generatedRoll, department);

  const user = db.prepare('SELECT id, name, email, role, department, avatar_initials FROM users WHERE id = ?').get(userId);
  const token = createToken(user);
  res.status(201).json({ token, user });
});

router.get('/me', requireAuth, (req, res) => {
  const user = db
    .prepare('SELECT id, name, email, role, department, phone, avatar_initials, photo_url, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  let profile = null;
  if (user.role === 'mentor') {
    profile = db.prepare('SELECT * FROM mentor_profiles WHERE user_id = ?').get(user.id);
  } else if (user.role === 'student') {
    profile = db.prepare(`
      SELECT sp.*, m.name AS mentor_name, m.email AS mentor_email
      FROM student_profiles sp
      LEFT JOIN users m ON m.id = sp.mentor_id
      WHERE sp.user_id = ?
    `).get(user.id);
  }
  res.json({ user, profile });
});

export default router;
