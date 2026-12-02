import express from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();

// List scheduled meetings (role-scoped)
router.get('/', requireAuth, (req, res) => {
  let query = `
    SELECT sm.*,
           s.name AS student_name, s.email AS student_email, sp.roll_number, sp.department,
           m.name AS mentor_name, m.email AS mentor_email, mp.office_hours AS mentor_office_hours
    FROM scheduled_meetings sm
    JOIN users s ON s.id = sm.student_id
    LEFT JOIN student_profiles sp ON sp.user_id = s.id
    JOIN users m ON m.id = sm.mentor_id
    LEFT JOIN mentor_profiles mp ON mp.user_id = m.id
    WHERE 1=1
  `;
  const params = [];

  if (req.user.role === 'mentor') {
    query += ' AND (sm.mentor_id = ? OR sp.mentor_id = ?)';
    params.push(req.user.id, req.user.id);
  } else if (req.user.role === 'student') {
    query += ' AND sm.student_id = ?';
    params.push(req.user.id);
  }

  query += ' ORDER BY sm.scheduled_date ASC, sm.scheduled_time ASC, sm.id DESC';
  res.json(db.prepare(query).all(...params));
});

// Create / request a scheduled meeting
router.post('/', requireAuth, (req, res) => {
  const {
    student_id,
    mentor_id,
    scheduled_date,
    scheduled_time,
    duration_minutes = 30,
    meeting_mode = 'In-Person',
    location_or_link = '',
    meeting_type = 'Weekly Check-in',
    agenda = '',
    notes = '',
  } = req.body || {};

  if (!scheduled_date || !scheduled_time) {
    return res.status(400).json({ error: 'Scheduled date and time are required' });
  }

  const targetStudentId = req.user.role === 'student' ? req.user.id : Number(student_id);
  if (!targetStudentId) {
    return res.status(400).json({ error: 'Student is required' });
  }

  const sp = db.prepare('SELECT mentor_id FROM student_profiles WHERE user_id = ?').get(targetStudentId);
  if (!sp) return res.status(404).json({ error: 'Student not found' });

  const resolvedMentorId =
    req.user.role === 'mentor'
      ? req.user.id
      : mentor_id
      ? Number(mentor_id)
      : sp.mentor_id;

  if (!resolvedMentorId) {
    return res.status(400).json({ error: 'No faculty mentor is assigned to this student yet' });
  }

  if (req.user.role === 'mentor' && sp.mentor_id && sp.mentor_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only schedule meetings for your assigned mentees' });
  }

  const initialStatus = req.user.role === 'student' ? 'Requested' : 'Confirmed';

  const info = db.prepare(`
    INSERT INTO scheduled_meetings (
      mentor_id, student_id, scheduled_date, scheduled_time, duration_minutes,
      meeting_mode, location_or_link, meeting_type, agenda, status, requested_by, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    resolvedMentorId,
    targetStudentId,
    scheduled_date,
    scheduled_time,
    Number(duration_minutes) || 30,
    meeting_mode,
    location_or_link.trim(),
    meeting_type,
    agenda.trim(),
    initialStatus,
    req.user.role,
    notes.trim()
  );

  res.status(201).json({ id: Number(info.lastInsertRowid), status: initialStatus });
});

// Update schedule status, time, location, or notes
router.patch('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM scheduled_meetings WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Scheduled meeting not found' });

  if (req.user.role === 'student' && existing.student_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  if (req.user.role === 'mentor' && existing.mentor_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const {
    status,
    scheduled_date,
    scheduled_time,
    duration_minutes,
    meeting_mode,
    location_or_link,
    notes,
  } = req.body || {};

  // Students can only cancel or reschedule their own meetings, not self-confirm
  if (req.user.role === 'student' && status && !['Cancelled', 'Rescheduled'].includes(status)) {
    return res.status(403).json({ error: 'Only mentors or admins can confirm or complete a meeting' });
  }

  db.prepare(`
    UPDATE scheduled_meetings
    SET status = ?,
        scheduled_date = ?,
        scheduled_time = ?,
        duration_minutes = ?,
        meeting_mode = ?,
        location_or_link = ?,
        notes = ?
    WHERE id = ?
  `).run(
    status || existing.status,
    scheduled_date || existing.scheduled_date,
    scheduled_time || existing.scheduled_time,
    duration_minutes ? Number(duration_minutes) : existing.duration_minutes,
    meeting_mode || existing.meeting_mode,
    location_or_link !== undefined ? location_or_link.trim() : existing.location_or_link,
    notes !== undefined ? notes.trim() : existing.notes,
    id
  );

  res.json({ ok: true });
});

router.delete('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM scheduled_meetings WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Scheduled meeting not found' });
  if (req.user.role === 'student' && existing.student_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  if (req.user.role === 'mentor' && existing.mentor_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  db.prepare('DELETE FROM scheduled_meetings WHERE id = ?').run(id);
  res.json({ ok: true });
});

export default router;
