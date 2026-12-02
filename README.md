# MentorConnect — College Mentorship & Student Progress Platform

MentorConnect is a centralized full-stack web platform designed for colleges to digitize faculty-student mentoring, eliminate lost discussion records, schedule mentoring appointments, and continuously monitor academic & personal development.

## Core Modules Implemented

1. **User Management (`Admin`, `Mentor`, `Student` portals)** — Role-based authentication, account creation, and faculty mentor-to-student assignment.
2. **Student 360° Profile** — Academic details (CGPA, semester, roll number), technical skills, interests, achievements, and career goals.
3. **Student Meeting Schedule** — Book, confirm, reschedule, and track In-Person or Online mentoring appointments.
4. **Meeting Management** — Structured weekly/monthly mentoring logs with discussion summaries, mentor observations, mood tracking, follow-up dates, and action items.
5. **Progress Tracking** — Subject-wise internal/external marks, attendance tracking, and automatic overall CGPA/attendance updates.
6. **Goal Management** — Academic, Technical Skill, Career, and Personal Development goals with priority levels, due dates, and interactive progress tracking.
7. **Feedback & Self-Assessment System** — Student session feedback and monthly self-assessments (confidence, stress level, weekly study hours, strengths, and challenges).
8. **Reports & Analytics** — Cohort risk distribution, department-wise averages, CSV export, and printable/PDF Individual Student Progress Reports.

## Running the Project

```bash
# 1. Install dependencies
npm install
npm --prefix client install

# 2. Run in development mode (Express API on :4000 + Vite React on :5173)
npm run dev

# Or build and run unified production server on :4000
npm run build
npm start
```

## First-Time Setup

On a fresh database, open the app and complete the **Initial Admin Setup** form to create your first Administrator account. From the Admin portal you can create Faculty Mentor and Student accounts, assign mentors, or allow students to self-register.

You can also manage the SQLite database with:

```bash
npm run db:init    # Initialize schema
npm run db:clean   # Wipe all tables and recreate empty schema
npm run db:stats   # Show table row counts
```
