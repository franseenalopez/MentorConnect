import express from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = express.Router();

function parseJson(str) {
  try {
    return JSON.parse(str || '[]');
  } catch {
    return [];
  }
}

router.get('/', requireAuth, (req, res) => {
  const studentFilter = req.query.studentId ? Number(req.query.studentId) : null;
  let query = `
    SELECT mt.*, s.name AS student_name, sp.roll_number, sp.department, m.name AS mentor_name
    FROM meetings mt
    JOIN users s ON s.id = mt.student_id
    LEFT JOIN student_profiles sp ON sp.user_id = s.id
    LEFT JOIN users m ON m.id = mt.mentor_id
    WHERE 1=1
  `;
  const params = [];

  if (req.user.role === 'mentor') {
    query += ' AND (mt.mentor_id = ? OR sp.mentor_id = ?)';
    params.push(req.user.id, req.user.id);
  } else if (req.user.role === 'student') {
    query += ' AND mt.student_id = ?';
    params.push(req.user.id);
  }

  if (studentFilter) {
    query += ' AND mt.student_id = ?';
    params.push(studentFilter);
  }

  query += ' ORDER BY mt.meeting_date DESC, mt.id DESC';
  const rows = db.prepare(query).all(...params);
  res.json(rows.map((r) => ({ ...r, action_items: parseJson(r.action_items) })));
});

router.post('/', requireAuth, requireRole('admin', 'mentor'), (req, res) => {
  const {
    student_id,
    meeting_date,
    meeting_type = 'Weekly Check-in',
    title,
    discussion_summary,
    mentor_observations = '',
    action_items = [],
    mood_rating = 4,
    follow_up_date = '',
  } = req.body || {};

  if (!student_id || !meeting_date || !title || !discussion_summary) {
    return res.status(400).json({ error: 'Student, date, title, and discussion summary are required' });
  }

  const sp = db.prepare('SELECT mentor_id FROM student_profiles WHERE user_id = ?').get(Number(student_id));
  if (!sp) return res.status(404).json({ error: 'Student not found' });

  if (req.user.role === 'mentor' && sp.mentor_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only log meetings for your assigned mentees' });
  }

  const mentorId = req.user.role === 'mentor' ? req.user.id : sp.mentor_id || req.user.id;
  const info = db.prepare(`
    INSERT INTO meetings (
      mentor_id, student_id, meeting_date, meeting_type, title,
      discussion_summary, mentor_observations, action_items, mood_rating, follow_up_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    mentorId,
    Number(student_id),
    meeting_date,
    meeting_type,
    title.trim(),
    discussion_summary.trim(),
    mentor_observations.trim(),
    JSON.stringify(Array.isArray(action_items) ? action_items.filter(Boolean) : []),
    Number(mood_rating) || 4,
    follow_up_date
  );

  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

router.delete('/:id', requireAuth, requireRole('admin', 'mentor'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM meetings WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Meeting not found' });
  if (req.user.role === 'mentor' && existing.mentor_id !== req.user.id) {
    return res.status(403).json({ error: 'Cannot delete another mentor’s meeting record' });
  }
  db.prepare('DELETE FROM meetings WHERE id = ?').run(id);
  res.json({ ok: true });
});

export default router;
