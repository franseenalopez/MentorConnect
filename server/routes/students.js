import express from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { computeRiskAssessment, gatherStudentContext } from '../studentAnalytics.js';

const router = express.Router();

function parseJson(str, fallback = []) {
  try {
    return JSON.parse(str || '[]');
  } catch {
    return fallback;
  }
}

function canAccessStudent(reqUser, studentId) {
  if (reqUser.role === 'admin') return true;
  if (reqUser.role === 'student') return reqUser.id === Number(studentId);
  if (reqUser.role === 'mentor') {
    const row = db.prepare('SELECT mentor_id FROM student_profiles WHERE user_id = ?').get(Number(studentId));
    return row && row.mentor_id === reqUser.id;
  }
  return false;
}

// List students (role-scoped)
router.get('/', requireAuth, (req, res) => {
  let rows = [];
  const baseQuery = `
    SELECT u.id, u.name, u.email, u.department, u.phone, u.avatar_initials,
           sp.roll_number, sp.semester, sp.batch, sp.cgpa, sp.attendance_pct,
           sp.mentor_id, sp.skills, sp.interests, sp.career_goals, sp.achievements, sp.bio,
           m.name AS mentor_name,
           (SELECT COUNT(*) FROM meetings mt WHERE mt.student_id = u.id) AS meeting_count,
           (SELECT MAX(meeting_date) FROM meetings mt WHERE mt.student_id = u.id) AS last_meeting_date,
           (SELECT COUNT(*) FROM goals g WHERE g.student_id = u.id AND g.status != 'Completed') AS pending_goals
    FROM users u
    JOIN student_profiles sp ON sp.user_id = u.id
    LEFT JOIN users m ON m.id = sp.mentor_id
    WHERE u.role = 'student'
  `;

  if (req.user.role === 'admin') {
    rows = db.prepare(`${baseQuery} ORDER BY u.name ASC`).all();
  } else if (req.user.role === 'mentor') {
    rows = db.prepare(`${baseQuery} AND sp.mentor_id = ? ORDER BY u.name ASC`).all(req.user.id);
  } else {
    rows = db.prepare(`${baseQuery} AND u.id = ?`).all(req.user.id);
  }

  const enriched = rows.map((r) => {
    const ctx = gatherStudentContext(r.id);
    const risk = ctx ? computeRiskAssessment(ctx) : { riskLevel: 'Low', factors: [] };
    return {
      ...r,
      skills: parseJson(r.skills),
      interests: parseJson(r.interests),
      achievements: parseJson(r.achievements),
      risk_level: risk.riskLevel,
      risk_factors: risk.factors,
    };
  });

  res.json(enriched);
});

// Get full 360 student profile
router.get('/:id', requireAuth, (req, res) => {
  const studentId = Number(req.params.id);
  if (!canAccessStudent(req.user, studentId)) {
    return res.status(403).json({ error: 'Access denied to this student profile' });
  }

  const student = db.prepare(`
    SELECT u.id, u.name, u.email, u.department, u.phone, u.avatar_initials,
           sp.roll_number, sp.semester, sp.batch, sp.cgpa, sp.attendance_pct,
           sp.mentor_id, sp.skills, sp.interests, sp.career_goals, sp.achievements, sp.guardian_contact, sp.bio,
           m.name AS mentor_name, m.email AS mentor_email, mp.designation AS mentor_designation, mp.office_hours AS mentor_office_hours
    FROM users u
    JOIN student_profiles sp ON sp.user_id = u.id
    LEFT JOIN users m ON m.id = sp.mentor_id
    LEFT JOIN mentor_profiles mp ON mp.user_id = sp.mentor_id
    WHERE u.id = ? AND u.role = 'student'
  `).get(studentId);

  if (!student) return res.status(404).json({ error: 'Student not found' });

  const academics = db.prepare(`
    SELECT * FROM academic_records WHERE student_id = ? ORDER BY semester DESC, subject_code ASC
  `).all(studentId);

  const meetings = db.prepare(`
    SELECT mt.*, m.name AS mentor_name
    FROM meetings mt
    LEFT JOIN users m ON m.id = mt.mentor_id
    WHERE mt.student_id = ?
    ORDER BY mt.meeting_date DESC, mt.id DESC
  `).all(studentId).map((m) => ({ ...m, action_items: parseJson(m.action_items) }));

  const goals = db.prepare(`
    SELECT g.*, m.name AS mentor_name
    FROM goals g
    LEFT JOIN users m ON m.id = g.mentor_id
    WHERE g.student_id = ?
    ORDER BY CASE g.status WHEN 'In Progress' THEN 1 WHEN 'Pending' THEN 2 ELSE 3 END, g.due_date ASC
  `).all(studentId);

  const feedbacks = db.prepare(`
    SELECT * FROM feedbacks WHERE student_id = ? ORDER BY created_at DESC
  `).all(studentId);

  const ctx = gatherStudentContext(studentId);
  const risk = ctx ? computeRiskAssessment(ctx) : { riskLevel: 'Low', factors: [] };

  res.json({
    profile: {
      ...student,
      skills: parseJson(student.skills),
      interests: parseJson(student.interests),
      achievements: parseJson(student.achievements),
      risk_level: risk.riskLevel,
      risk_factors: risk.factors,
    },
    academics,
    meetings,
    goals,
    feedbacks,
  });
});

// Update student profile (skills, interests, career_goals, achievements, bio, academic info)
router.put('/:id/profile', requireAuth, (req, res) => {
  const studentId = Number(req.params.id);
  if (!canAccessStudent(req.user, studentId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const existing = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(studentId);
  if (!existing) return res.status(404).json({ error: 'Student not found' });

  const {
    skills,
    interests,
    career_goals,
    achievements,
    bio,
    guardian_contact,
    cgpa,
    attendance_pct,
    semester,
  } = req.body || {};

  // Students can update skills, interests, career_goals, achievements, bio; mentors/admins can also update cgpa/attendance/semester
  const isStaff = req.user.role === 'admin' || req.user.role === 'mentor';

  db.prepare(`
    UPDATE student_profiles
    SET skills = ?,
        interests = ?,
        career_goals = ?,
        achievements = ?,
        bio = ?,
        guardian_contact = ?,
        cgpa = ?,
        attendance_pct = ?,
        semester = ?
    WHERE user_id = ?
  `).run(
    JSON.stringify(Array.isArray(skills) ? skills : parseJson(existing.skills)),
    JSON.stringify(Array.isArray(interests) ? interests : parseJson(existing.interests)),
    career_goals !== undefined ? career_goals : existing.career_goals,
    JSON.stringify(Array.isArray(achievements) ? achievements : parseJson(existing.achievements)),
    bio !== undefined ? bio : existing.bio,
    guardian_contact !== undefined ? guardian_contact : existing.guardian_contact,
    isStaff && cgpa !== undefined ? Number(cgpa) : existing.cgpa,
    isStaff && attendance_pct !== undefined ? Number(attendance_pct) : existing.attendance_pct,
    isStaff && semester !== undefined ? Number(semester) : existing.semester,
    studentId
  );

  res.json({ ok: true });
});

// Mentor/Admin: add or update academic subject record
router.post('/:id/academics', requireAuth, requireRole('admin', 'mentor'), (req, res) => {
  const studentId = Number(req.params.id);
  if (!canAccessStudent(req.user, studentId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { semester, subject_code, subject_name, internal_marks, external_marks, attendance_pct } = req.body || {};
  if (!subject_code || !subject_name) {
    return res.status(400).json({ error: 'Subject code and name are required' });
  }

  const internal = Number(internal_marks) || 0;
  const external = Number(external_marks) || 0;
  const total = Math.min(100, Math.max(0, internal + external));
  const att = Math.min(100, Math.max(0, Number(attendance_pct) || 0));

  const grade =
    total >= 90 ? 'O' :
    total >= 80 ? 'A+' :
    total >= 70 ? 'A' :
    total >= 60 ? 'B+' :
    total >= 50 ? 'B' :
    total >= 40 ? 'C' : 'F';

  const existing = db
    .prepare('SELECT id FROM academic_records WHERE student_id = ? AND upper(subject_code) = upper(?) AND semester = ?')
    .get(studentId, subject_code.trim(), Number(semester) || 5);

  if (existing) {
    db.prepare(`
      UPDATE academic_records
      SET subject_name = ?, internal_marks = ?, external_marks = ?, total_marks = ?, attendance_pct = ?, grade = ?, recorded_at = datetime('now')
      WHERE id = ?
    `).run(subject_name.trim(), internal, external, total, att, grade, existing.id);
  } else {
    db.prepare(`
      INSERT INTO academic_records (student_id, semester, subject_code, subject_name, internal_marks, external_marks, total_marks, attendance_pct, grade)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(studentId, Number(semester) || 5, subject_code.trim().toUpperCase(), subject_name.trim(), internal, external, total, att, grade);
  }

  // Recompute average attendance and approximate CGPA from subject records
  const stats = db.prepare(`
    SELECT AVG(total_marks) AS avg_marks, AVG(attendance_pct) AS avg_att
    FROM academic_records WHERE student_id = ?
  `).get(studentId);

  if (stats && stats.avg_marks !== null) {
    const newCgpa = Number(((stats.avg_marks / 10) + 0.35).toFixed(2));
    const clampedCgpa = Math.min(10, Math.max(0, newCgpa));
    const newAtt = Math.round(stats.avg_att);
    db.prepare('UPDATE student_profiles SET cgpa = ?, attendance_pct = ? WHERE user_id = ?').run(clampedCgpa, newAtt, studentId);
  }

  res.status(201).json({ ok: true });
});

export default router;
