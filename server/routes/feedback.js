import express from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  let query = `
    SELECT f.*, s.name AS student_name, sp.roll_number, m.name AS mentor_name
    FROM feedbacks f
    JOIN users s ON s.id = f.student_id
    LEFT JOIN student_profiles sp ON sp.user_id = s.id
    LEFT JOIN users m ON m.id = f.mentor_id
    WHERE 1=1
  `;
  const params = [];

  if (req.user.role === 'mentor') {
    query += ' AND (sp.mentor_id = ? OR f.mentor_id = ?)';
    params.push(req.user.id, req.user.id);
  } else if (req.user.role === 'student') {
    query += ' AND f.student_id = ?';
    params.push(req.user.id);
  }

  query += ' ORDER BY f.created_at DESC, f.id DESC';
  res.json(db.prepare(query).all(...params));
});

router.post('/', requireAuth, (req, res) => {
  const {
    student_id,
    meeting_id = null,
    type = 'Self-Assessment',
    mentor_helpfulness = 5,
    confidence_level = 3,
    stress_level = 3,
    study_hours_weekly = 15,
    strengths = '',
    challenges = '',
    comments = '',
  } = req.body || {};

  const targetStudentId = req.user.role === 'student' ? req.user.id : Number(student_id);
  if (!targetStudentId) {
    return res.status(400).json({ error: 'Student ID is required' });
  }

  const sp = db.prepare('SELECT mentor_id FROM student_profiles WHERE user_id = ?').get(targetStudentId);
  if (!sp) return res.status(404).json({ error: 'Student not found' });

  const info = db.prepare(`
    INSERT INTO feedbacks (
      student_id, mentor_id, meeting_id, type, mentor_helpfulness,
      confidence_level, stress_level, study_hours_weekly, strengths, challenges, comments
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    targetStudentId,
    sp.mentor_id || null,
    meeting_id ? Number(meeting_id) : null,
    type,
    Number(mentor_helpfulness) || 5,
    Number(confidence_level) || 3,
    Number(stress_level) || 3,
    Number(study_hours_weekly) || 15,
    strengths.trim(),
    challenges.trim(),
    comments.trim()
  );

  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

export default router;
