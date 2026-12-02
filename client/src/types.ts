export type UserRole = 'admin' | 'mentor' | 'student';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  avatar_initials: string;
  photo_url?: string;
  phone?: string;
}

export interface PublicMentor {
  id: number;
  name: string;
  department: string;
  avatar_initials: string;
  photo_url?: string;
  designation?: string;
  specialization?: string;
}

export interface StudentSummary {
  id: number;
  name: string;
  email: string;
  department: string;
  phone?: string;
  avatar_initials: string;
  roll_number: string;
  semester: number;
  batch: string;
  cgpa: number;
  attendance_pct: number;
  mentor_id: number | null;
  mentor_name: string | null;
  skills: string[];
  interests: string[];
  career_goals: string;
  achievements: string[];
  bio: string;
  meeting_count: number;
  last_meeting_date: string | null;
  pending_goals: number;
  risk_level: 'Low' | 'Moderate' | 'High';
  risk_factors: string[];
}

export interface AcademicRecord {
  id: number;
  student_id: number;
  semester: number;
  subject_code: string;
  subject_name: string;
  internal_marks: number;
  external_marks: number;
  total_marks: number;
  attendance_pct: number;
  grade: string;
  recorded_at: string;
}

export interface Meeting {
  id: number;
  mentor_id: number;
  student_id: number;
  student_name?: string;
  roll_number?: string;
  department?: string;
  mentor_name?: string;
  meeting_date: string;
  meeting_type: string;
  title: string;
  discussion_summary: string;
  mentor_observations: string;
  action_items: string[];
  mood_rating: number;
  follow_up_date: string;
  created_at: string;
}

export interface ScheduledMeeting {
  id: number;
  mentor_id: number;
  student_id: number;
  student_name: string;
  student_email: string;
  roll_number?: string;
  department?: string;
  mentor_name: string;
  mentor_email: string;
  mentor_office_hours?: string;
  scheduled_date: string;
  scheduled_time: string;
  duration_minutes: number;
  meeting_mode: 'In-Person' | 'Online';
  location_or_link: string;
  meeting_type: string;
  agenda: string;
  status: 'Requested' | 'Confirmed' | 'Rescheduled' | 'Completed' | 'Cancelled';
  requested_by: 'student' | 'mentor' | 'admin';
  notes: string;
  created_at: string;
}

export interface Goal {
  id: number;
  student_id: number;
  mentor_id: number | null;
  student_name?: string;
  roll_number?: string;
  mentor_name?: string;
  title: string;
  description: string;
  category: 'Academic' | 'Technical Skill' | 'Career' | 'Personal Development';
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Completed';
  progress_pct: number;
  due_date: string;
  created_at: string;
  updated_at: string;
}

export interface FeedbackItem {
  id: number;
  student_id: number;
  mentor_id: number | null;
  student_name?: string;
  roll_number?: string;
  mentor_name?: string;
  type: 'Session Feedback' | 'Self-Assessment';
  mentor_helpfulness: number;
  confidence_level: number;
  stress_level: number;
  study_hours_weekly: number;
  strengths: string;
  challenges: string;
  comments: string;
  created_at: string;
}

export interface Student360 {
  profile: StudentSummary & {
    mentor_email?: string;
    mentor_designation?: string;
    mentor_office_hours?: string;
    guardian_contact?: string;
  };
  academics: AcademicRecord[];
  meetings: Meeting[];
  goals: Goal[];
  feedbacks: FeedbackItem[];
}

export interface AnalyticsOverview {
  totalStudents: number;
  mentorCount: number;
  unassignedCount: number;
  avgCgpa: number;
  avgAttendance: number;
  meetingCount: number;
  goalStats: {
    total: number;
    completed: number;
    in_progress: number;
    pending: number;
  };
  riskDistribution: {
    high: number;
    moderate: number;
    low: number;
  };
  departmentStats: {
    department: string;
    students: number;
    avgCgpa: number;
    avgAttendance: number;
  }[];
  studentSummaries: {
    id: number;
    name: string;
    department: string;
    roll_number: string;
    semester: number;
    cgpa: number;
    attendance_pct: number;
    risk_level: 'Low' | 'Moderate' | 'High';
  }[];
}
