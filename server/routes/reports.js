import express from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { computeRiskAssessment, gatherStudentContext } from '../studentAnalytics.js';

const router = express.Router();

router.get('/analytics', requireAuth, (req, res) => {
  let studentFilterSql = '';
  const params = [];

  if (req.user.role === 'mentor') {
    studentFilterSql = 'WHERE sp.mentor_id = ?';
    params.push(req.user.id);
  } else if (req.user.role === 'student') {
    studentFilterSql = 'WHERE u.id = ?';
    params.push(req.user.id);
  }

  const students = db.prepare(`
    SELECT u.id, u.name, u.department, sp.roll_number, sp.semester, sp.cgpa, sp.attendance_pct, sp.mentor_id
    FROM users u
    JOIN student_profiles sp ON sp.user_id = u.id
    ${studentFilterSql}
  `).all(...params);

  let highRisk = 0;
  let moderateRisk = 0;
  let lowRisk = 0;
  const studentSummaries = students.map((s) => {
    const ctx = gatherStudentContext(s.id);
    const risk = ctx ? computeRiskAssessment(ctx) : { riskLevel: 'Low', factors: [] };
    if (risk.riskLevel === 'High') highRisk++;
    else if (risk.riskLevel === 'Moderate') moderateRisk++;
    else lowRisk++;
    return { ...s, risk_level: risk.riskLevel };
  });

  const avgCgpa = students.length
    ? Number((students.reduce((acc, s) => acc + s.cgpa, 0) / students.length).toFixed(2))
    : 0;
  const avgAttendance = students.length
    ? Math.round(students.reduce((acc, s) => acc + s.attendance_pct, 0) / students.length)
    : 0;

  // Meetings & goals scoped
  let meetingCount = 0;
  let goalStats = { total: 0, completed: 0, in_progress: 0, pending: 0 };

  if (req.user.role === 'admin') {
    meetingCount = db.prepare('SELECT COUNT(*) AS cnt FROM meetings').get().cnt;
    goalStats = {
      total: db.prepare('SELECT COUNT(*) AS cnt FROM goals').get().cnt,
      completed: db.prepare("SELECT COUNT(*) AS cnt FROM goals WHERE status = 'Completed'").get().cnt,
      in_progress: db.prepare("SELECT COUNT(*) AS cnt FROM goals WHERE status = 'In Progress'").get().cnt,
      pending: db.prepare("SELECT COUNT(*) AS cnt FROM goals WHERE status = 'Pending'").get().cnt,
    };
  } else if (req.user.role === 'mentor') {
    meetingCount = db.prepare('SELECT COUNT(*) AS cnt FROM meetings WHERE mentor_id = ?').get(req.user.id).cnt;
    goalStats = {
      total: db.prepare('SELECT COUNT(*) AS cnt FROM goals g JOIN student_profiles sp ON sp.user_id = g.student_id WHERE sp.mentor_id = ?').get(req.user.id).cnt,
      completed: db.prepare("SELECT COUNT(*) AS cnt FROM goals g JOIN student_profiles sp ON sp.user_id = g.student_id WHERE sp.mentor_id = ? AND g.status = 'Completed'").get(req.user.id).cnt,
      in_progress: db.prepare("SELECT COUNT(*) AS cnt FROM goals g JOIN student_profiles sp ON sp.user_id = g.student_id WHERE sp.mentor_id = ? AND g.status = 'In Progress'").get(req.user.id).cnt,
      pending: db.prepare("SELECT COUNT(*) AS cnt FROM goals g JOIN student_profiles sp ON sp.user_id = g.student_id WHERE sp.mentor_id = ? AND g.status = 'Pending'").get(req.user.id).cnt,
    };
  } else {
    meetingCount = db.prepare('SELECT COUNT(*) AS cnt FROM meetings WHERE student_id = ?').get(req.user.id).cnt;
    goalStats = {
      total: db.prepare('SELECT COUNT(*) AS cnt FROM goals WHERE student_id = ?').get(req.user.id).cnt,
      completed: db.prepare("SELECT COUNT(*) AS cnt FROM goals WHERE student_id = ? AND status = 'Completed'").get(req.user.id).cnt,
      in_progress: db.prepare("SELECT COUNT(*) AS cnt FROM goals WHERE student_id = ? AND status = 'In Progress'").get(req.user.id).cnt,
      pending: db.prepare("SELECT COUNT(*) AS cnt FROM goals WHERE student_id = ? AND status = 'Pending'").get(req.user.id).cnt,
    };
  }

  const mentorCount = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'mentor'").get().cnt;
  const unassignedCount = db.prepare('SELECT COUNT(*) AS cnt FROM student_profiles WHERE mentor_id IS NULL').get().cnt;

  const deptMap = {};
  for (const s of students) {
    if (!deptMap[s.department]) deptMap[s.department] = { department: s.department, count: 0, cgpaSum: 0, attSum: 0 };
    deptMap[s.department].count++;
    deptMap[s.department].cgpaSum += s.cgpa;
    deptMap[s.department].attSum += s.attendance_pct;
  }
  const departmentStats = Object.values(deptMap).map((d) => ({
    department: d.department,
    students: d.count,
    avgCgpa: Number((d.cgpaSum / d.count).toFixed(2)),
    avgAttendance: Math.round(d.attSum / d.count),
  }));

  res.json({
    totalStudents: students.length,
    mentorCount,
    unassignedCount,
    avgCgpa,
    avgAttendance,
    meetingCount,
    goalStats,
    riskDistribution: { high: highRisk, moderate: moderateRisk, low: lowRisk },
    departmentStats,
    studentSummaries,
  });
});

router.get('/student/:id', requireAuth, (req, res) => {
  const studentId = Number(req.params.id);
  if (req.user.role === 'student' && req.user.id !== studentId) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const ctx = gatherStudentContext(studentId);
  if (!ctx) return res.status(404).json({ error: 'Student not found' });
  if (req.user.role === 'mentor' && ctx.student.mentor_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const mentor = ctx.student.mentor_id
    ? db.prepare(`
        SELECT u.name, u.email, mp.designation, mp.office_hours
        FROM users u LEFT JOIN mentor_profiles mp ON mp.user_id = u.id
        WHERE u.id = ?
      `).get(ctx.student.mentor_id)
    : null;

  const risk = computeRiskAssessment(ctx);
  res.json({
    generatedAt: new Date().toISOString(),
    mentor,
    risk,
    ...ctx,
  });
});

export default router;
