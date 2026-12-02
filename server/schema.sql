-- MentorConnect Relational Database Schema (SQLite)
-- Covers: User Management, Student Profiles, Academics, Mentoring Meetings,
-- Goals, Feedback & Self-Assessments, and AI Guidance Suggestions.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'mentor', 'student')),
  department TEXT NOT NULL DEFAULT 'Computer Science',
  phone TEXT NOT NULL DEFAULT '',
  avatar_initials TEXT NOT NULL DEFAULT 'MC',
  photo_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mentor_profiles (
  user_id INTEGER PRIMARY KEY,
  designation TEXT NOT NULL DEFAULT 'Assistant Professor',
  specialization TEXT NOT NULL DEFAULT '',
  office_hours TEXT NOT NULL DEFAULT 'Mon & Wed 2:00 PM - 4:00 PM',
  max_mentees INTEGER NOT NULL DEFAULT 15 CHECK (max_mentees > 0),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_profiles (
  user_id INTEGER PRIMARY KEY,
  roll_number TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  semester INTEGER NOT NULL DEFAULT 5 CHECK (semester BETWEEN 1 AND 10),
  batch TEXT NOT NULL DEFAULT '2024-2028',
  cgpa REAL NOT NULL DEFAULT 0 CHECK (cgpa BETWEEN 0 AND 10),
  attendance_pct REAL NOT NULL DEFAULT 0 CHECK (attendance_pct BETWEEN 0 AND 100),
  mentor_id INTEGER,
  skills TEXT NOT NULL DEFAULT '[]',
  interests TEXT NOT NULL DEFAULT '[]',
  career_goals TEXT NOT NULL DEFAULT '',
  achievements TEXT NOT NULL DEFAULT '[]',
  guardian_contact TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS academic_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 10),
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  internal_marks REAL NOT NULL DEFAULT 0 CHECK (internal_marks BETWEEN 0 AND 100),
  external_marks REAL NOT NULL DEFAULT 0 CHECK (external_marks BETWEEN 0 AND 100),
  total_marks REAL NOT NULL DEFAULT 0 CHECK (total_marks BETWEEN 0 AND 100),
  attendance_pct REAL NOT NULL DEFAULT 0 CHECK (attendance_pct BETWEEN 0 AND 100),
  grade TEXT NOT NULL DEFAULT 'B',
  recorded_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (student_id, semester, subject_code),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS meetings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mentor_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  meeting_date TEXT NOT NULL,
  meeting_type TEXT NOT NULL DEFAULT 'Weekly Check-in',
  title TEXT NOT NULL,
  discussion_summary TEXT NOT NULL,
  mentor_observations TEXT NOT NULL DEFAULT '',
  action_items TEXT NOT NULL DEFAULT '[]',
  mood_rating INTEGER NOT NULL DEFAULT 4 CHECK (mood_rating BETWEEN 1 AND 5),
  follow_up_date TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  mentor_id INTEGER,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Academic' CHECK (category IN ('Academic', 'Technical Skill', 'Career', 'Personal Development')),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('High', 'Medium', 'Low')),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  progress_pct INTEGER NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  due_date TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS feedbacks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  mentor_id INTEGER,
  meeting_id INTEGER,
  type TEXT NOT NULL CHECK (type IN ('Session Feedback', 'Self-Assessment')),
  mentor_helpfulness INTEGER NOT NULL DEFAULT 5 CHECK (mentor_helpfulness BETWEEN 1 AND 5),
  confidence_level INTEGER NOT NULL DEFAULT 3 CHECK (confidence_level BETWEEN 1 AND 5),
  stress_level INTEGER NOT NULL DEFAULT 3 CHECK (stress_level BETWEEN 1 AND 5),
  study_hours_weekly INTEGER NOT NULL DEFAULT 15 CHECK (study_hours_weekly >= 0),
  strengths TEXT NOT NULL DEFAULT '',
  challenges TEXT NOT NULL DEFAULT '',
  comments TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS scheduled_meetings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mentor_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  scheduled_date TEXT NOT NULL,
  scheduled_time TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (duration_minutes > 0),
  meeting_mode TEXT NOT NULL DEFAULT 'In-Person' CHECK (meeting_mode IN ('In-Person', 'Online')),
  location_or_link TEXT NOT NULL DEFAULT '',
  meeting_type TEXT NOT NULL DEFAULT 'Weekly Check-in',
  agenda TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled')),
  requested_by TEXT NOT NULL DEFAULT 'student' CHECK (requested_by IN ('student', 'mentor', 'admin')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes for fast role-scoped queries and analytics
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_student_mentor ON student_profiles(mentor_id);
CREATE INDEX IF NOT EXISTS idx_academics_student ON academic_records(student_id, semester);
CREATE INDEX IF NOT EXISTS idx_meetings_student ON meetings(student_id, meeting_date DESC);
CREATE INDEX IF NOT EXISTS idx_meetings_mentor ON meetings(mentor_id, meeting_date DESC);
CREATE INDEX IF NOT EXISTS idx_goals_student ON goals(student_id, status);
CREATE INDEX IF NOT EXISTS idx_feedbacks_student ON feedbacks(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sched_student ON scheduled_meetings(student_id, scheduled_date ASC);
CREATE INDEX IF NOT EXISTS idx_sched_mentor ON scheduled_meetings(mentor_id, scheduled_date ASC);
