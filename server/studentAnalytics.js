import { db } from './db.js';

function safeJson(str, fallback = []) {
  try {
    return JSON.parse(str || '[]');
  } catch {
    return fallback;
  }
}

export function gatherStudentContext(studentId) {
  const user = db.prepare(`
    SELECT u.id, u.name, u.email, u.department, sp.*
    FROM users u
    JOIN student_profiles sp ON sp.user_id = u.id
    WHERE u.id = ? AND u.role = 'student'
  `).get(studentId);

  if (!user) return null;

  const academics = db.prepare(`
    SELECT * FROM academic_records WHERE student_id = ? ORDER BY semester DESC, subject_code ASC
  `).all(studentId);

  const meetings = db.prepare(`
    SELECT * FROM meetings WHERE student_id = ? ORDER BY meeting_date DESC, id DESC LIMIT 5
  `).all(studentId);

  const goals = db.prepare(`
    SELECT * FROM goals WHERE student_id = ? ORDER BY created_at DESC
  `).all(studentId);

  const feedbacks = db.prepare(`
    SELECT * FROM feedbacks WHERE student_id = ? ORDER BY created_at DESC LIMIT 3
  `).all(studentId);

  return {
    student: {
      ...user,
      skills: safeJson(user.skills),
      interests: safeJson(user.interests),
      achievements: safeJson(user.achievements),
    },
    academics,
    meetings: meetings.map((m) => ({ ...m, action_items: safeJson(m.action_items) })),
    goals,
    feedbacks,
  };
}

export function computeRiskAssessment(ctx) {
  const { student, academics, goals, feedbacks, meetings } = ctx;
  const factors = [];
  let riskScore = 0;

  if (student.attendance_pct < 75) {
    riskScore += 3;
    factors.push(`Overall attendance (${student.attendance_pct}%) is below the 75% institutional threshold.`);
  } else if (student.attendance_pct < 80) {
    riskScore += 1;
    factors.push(`Attendance (${student.attendance_pct}%) is close to the 75% warning zone.`);
  }

  if (student.cgpa < 6.5) {
    riskScore += 3;
    factors.push(`CGPA (${student.cgpa.toFixed(2)}) indicates need for structured academic recovery.`);
  } else if (student.cgpa < 7.5) {
    riskScore += 1;
    factors.push(`CGPA (${student.cgpa.toFixed(2)}) has room to improve for top placement eligibility.`);
  }

  const weakSubjects = academics.filter((a) => a.total_marks < 55 || a.attendance_pct < 75);
  if (weakSubjects.length > 0) {
    riskScore += Math.min(2, weakSubjects.length);
    factors.push(`Attention needed in: ${weakSubjects.map((w) => `${w.subject_code} (${w.total_marks}%, ${w.attendance_pct}% att)`).join(', ')}.`);
  }

  const pendingHighGoals = goals.filter((g) => g.status !== 'Completed' && g.priority === 'High');
  if (pendingHighGoals.length >= 2) {
    riskScore += 1;
    factors.push(`${pendingHighGoals.length} high-priority goals are still unfinished.`);
  }

  const latestFeedback = feedbacks[0];
  if (latestFeedback) {
    if (latestFeedback.stress_level >= 4) {
      riskScore += 2;
      factors.push(`Recent self-assessment reported elevated stress (${latestFeedback.stress_level}/5).`);
    }
    if (latestFeedback.confidence_level <= 2) {
      riskScore += 1;
      factors.push(`Student confidence level is low (${latestFeedback.confidence_level}/5).`);
    }
  }

  if (meetings.length === 0) {
    riskScore += 1;
    factors.push('No mentoring sessions logged yet.');
  }

  let riskLevel = 'Low';
  if (riskScore >= 4) riskLevel = 'High';
  else if (riskScore >= 2) riskLevel = 'Moderate';

  return { riskLevel, riskScore, factors, weakSubjects };
}
