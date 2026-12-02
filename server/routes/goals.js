import express from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const studentFilter = req.query.studentId ? Number(req.query.studentId) : null;
  let query = `
    SELECT g.*, s.name AS student_name, sp.roll_number, m.name AS mentor_name
    FROM goals g
    JOIN users s ON s.id = g.student_id
    LEFT JOIN student_profiles sp ON sp.user_id = s.id
    LEFT JOIN users m ON m.id = g.mentor_id
    WHERE 1=1
  `;
  const params = [];

  if (req.user.role === 'mentor') {
    query += ' AND (sp.mentor_id = ? OR g.mentor_id = ?)';
    params.push(req.user.id, req.user.id);
  } else if (req.user.role === 'student') {
    query += ' AND g.student_id = ?';
    params.push(req.user.id);
  }

  if (studentFilter) {
    query += ' AND g.student_id = ?';
    params.push(studentFilter);
  }

  query += " ORDER BY CASE g.status WHEN 'In Progress' THEN 1 WHEN 'Pending' THEN 2 ELSE 3 END, g.due_date ASC, g.id DESC";
  res.json(db.prepare(query).all(...params));
});

router.post('/', requireAuth, (req, res) => {
  const {
    student_id,
    title,
    description = '',
    category = 'Academic',
    priority = 'Medium',
    due_date = '',
  } = req.body || {};

  const targetStudentId = req.user.role === 'student' ? req.user.id : Number(student_id);
  if (!targetStudentId || !title) {
    return res.status(400).json({ error: 'Student and goal title are required' });
  }

  const sp = db.prepare('SELECT mentor_id FROM student_profiles WHERE user_id = ?').get(targetStudentId);
  if (!sp) return res.status(404).json({ error: 'Student not found' });

  if (req.user.role === 'mentor' && sp.mentor_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only assign goals to your mentees' });
  }

  const mentorId = req.user.role === 'mentor' ? req.user.id : sp.mentor_id;
  const info = db.prepare(`
    INSERT INTO goals (student_id, mentor_id, title, description, category, priority, status, progress_pct, due_date)
    VALUES (?, ?, ?, ?, ?, ?, 'Pending', 0, ?)
  `).run(targetStudentId, mentorId, title.trim(), description.trim(), category, priority, due_date);

  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

router.patch('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare(`
    SELECT g.*, sp.mentor_id AS assigned_mentor_id
    FROM goals g
    LEFT JOIN student_profiles sp ON sp.user_id = g.student_id
    WHERE g.id = ?
  `).get(id);

  if (!existing) return res.status(404).json({ error: 'Goal not found' });

  if (req.user.role === 'student' && existing.student_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  if (req.user.role === 'mentor' && existing.assigned_mentor_id !== req.user.id && existing.mentor_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { status, progress_pct, title, description, priority, due_date } = req.body || {};
  let nextProgress = progress_pct !== undefined ? Math.max(0, Math.min(100, Number(progress_pct))) : existing.progress_pct;
  let nextStatus = status || existing.status;

  if (status === 'Completed' && progress_pct === undefined) nextProgress = 100;
  if (nextProgress === 100 && status === undefined) nextStatus = 'Completed';
  else if (nextProgress > 0 && nextProgress < 100 && status === undefined && existing.status === 'Pending') {
    nextStatus = 'In Progress';
  }

  db.prepare(`
    UPDATE goals
    SET title = ?, description = ?, priority = ?, status = ?, progress_pct = ?, due_date = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title !== undefined ? title.trim() : existing.title,
    description !== undefined ? description.trim() : existing.description,
    priority || existing.priority,
    nextStatus,
    nextProgress,
    due_date !== undefined ? due_date : existing.due_date,
    id
  );

  res.json({ ok: true });
});

router.delete('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM goals WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Goal not found' });
  if (req.user.role === 'student' && existing.student_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  db.prepare('DELETE FROM goals WHERE id = ?').run(id);
  res.json({ ok: true });
});

export default router;
