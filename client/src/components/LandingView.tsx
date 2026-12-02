import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  MessageSquareText,
  Play,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api';
import { PublicMentor } from '../types';
import ArcCursor from './ArcCursor';
import { ScrollVelocityModules, VelocityModuleItem } from './ScrollVelocityModules';
import TextPressure from './TextPressure';

export function LandingView({
  needsSetup,
  isAuthenticated = false,
  onEnterPortal,
}: {
  needsSetup: boolean;
  isAuthenticated?: boolean;
  userName?: string;
  onEnterPortal: (initialMode?: 'login' | 'register') => void;
}) {
  const [mentors, setMentors] = useState<PublicMentor[]>([]);
  const [introState, setIntroState] = useState<'showing' | 'exiting' | 'done'>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'showing'
  );

  useEffect(() => {
    apiFetch<PublicMentor[]>('/users/public-mentors')
      .then(setMentors)
      .catch(() => setMentors([]));
  }, []);

  useEffect(() => {
    if (introState === 'done') return;
    const t1 = window.setTimeout(() => setIntroState('exiting'), 3400);
    const t2 = window.setTimeout(() => setIntroState('done'), 4400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [introState]);

  const modules: VelocityModuleItem[] = [
    {
      title: 'Student 360° Profiles',
      desc: 'Maintain academic details, skills, interests, achievements, and career goals.',
      icon: <Users className="w-5 h-5" />,
      beigeClass: 'bg-[#C0DE9D] border-[#9EC674]',
    },
    {
      title: 'Meeting Schedule',
      desc: 'Book, confirm, reschedule, and track In-Person or Online mentoring slots.',
      icon: <CalendarClock className="w-5 h-5" />,
      beigeClass: 'bg-[#EEB96E] border-[#DCA04C]',
    },
    {
      title: 'Mentoring Logs',
      desc: 'Record weekly/monthly discussions, mentor observations, and action items.',
      icon: <MessageSquareText className="w-5 h-5" />,
      beigeClass: 'bg-[#E5F2DA] border-[#C0DE9D]',
    },
    {
      title: 'Progress Tracking',
      desc: 'Monitor subject marks, CGPA, and attendance thresholds continuously.',
      icon: <BookOpen className="w-5 h-5" />,
      beigeClass: 'bg-[#FBF0DC] border-[#EEB96E]',
    },
    {
      title: 'Goal Management',
      desc: 'Assign academic & career milestones with priorities and completion tracking.',
      icon: <Target className="w-5 h-5" />,
      beigeClass: 'bg-[#D7ECE9] border-[#138487]/35',
    },
    {
      title: 'Feedback & Reports',
      desc: 'Collect student self-assessments and generate printable PDF progress reports.',
      icon: <HeartHandshake className="w-5 h-5" />,
      beigeClass: 'bg-[#C0DE9D] border-[#9EC674]',
    },
  ];

  return (
    <div className="min-h-screen bg-[#0F2A3D] text-white overflow-x-hidden">
      <ArcCursor coreColor="#FEF3C7" glowColor="#EEB96E" sparkColor="#C0DE9D" />

      {/* Opening Curtain Animation with TextPressure */}
      {introState !== 'done' && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-[60] bg-[#0B1F2E] flex flex-col items-center justify-center px-6 transition-all duration-1000 ease-out ${
            introState === 'exiting' ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="w-full max-w-3xl h-28 sm:h-36 flex items-center justify-center mb-3">
            <TextPressure
              text="MentorConnect"
              flex={true}
              alpha={false}
              stroke={false}
              width={true}
              weight={true}
              italic={true}
              radius={0.55}
              smoothing={0.65}
              idle="wave"
              idleSpeed={0.9}
              clickRipple={true}
              textColor="#FFFFFF"
              pressureColor="#EEB96E"
              minFontSize={36}
            />
          </div>
          <p className="text-xs sm:text-sm font-medium text-[#C0DE9D]/90 mb-5 mc-fade-up">
            College Mentorship & Student Progress Platform
          </p>
          <div className="w-56 h-1 rounded-full bg-white/15 overflow-hidden">
            <div className="h-full w-full rounded-full bg-gradient-to-r from-[#138487] via-[#C0DE9D] to-[#EEB96E] mc-splash-bar" />
          </div>
        </div>
      )}

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#0F2A3D]/90 backdrop-blur-md border-b border-white/10 mc-fade-down" style={{ animationDelay: '3.3s' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#138487] to-[#1C4959] flex items-center justify-center shadow-md border border-[#C0DE9D]/30">
              <GraduationCap className="w-5 h-5 text-[#EEB96E]" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">MentorConnect</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <a href="#home" className="text-[#EEB96E] font-semibold border-b-2 border-[#EEB96E] pb-0.5">
              Home
            </a>
            <a href="#growing" className="text-slate-200 hover:text-[#C0DE9D] transition-colors">
              Mentors
            </a>
            <a href="#modules" className="text-slate-200 hover:text-[#C0DE9D] transition-colors">
              Modules
            </a>
            <a href="#portals" className="text-slate-200 hover:text-[#C0DE9D] transition-colors">
              Portals
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {!needsSetup && !isAuthenticated && (
              <button
                onClick={() => onEnterPortal('register')}
                className="hidden sm:inline-block text-xs font-semibold text-[#C0DE9D] hover:text-white cursor-pointer"
              >
                Student Sign Up
              </button>
            )}
            <button
              onClick={() => onEnterPortal('login')}
              className="px-5 py-2.5 rounded-xl bg-[#EEB96E] hover:bg-[#f3c683] text-[#0F2A3D] text-xs sm:text-sm font-bold shadow-lg shadow-black/25 transition-all cursor-pointer"
            >
              {isAuthenticated ? 'Go to Dashboard' : needsSetup ? 'Admin Setup' : 'Open Portal'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section with Diagonal Teal Beams */}
      <section id="home" className="relative overflow-hidden pt-12 pb-20 lg:pt-16 lg:pb-28">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-24 w-[700px] h-[500px] bg-gradient-to-br from-[#138487]/30 via-[#1C4959]/25 to-transparent -rotate-12 blur-xl" />
          <div className="absolute top-16 left-1/4 w-[650px] h-[420px] bg-gradient-to-br from-[#138487]/20 via-[#C0DE9D]/5 to-transparent -rotate-12" />
          <div className="absolute -bottom-32 right-0 w-[600px] h-[500px] rounded-full bg-[#1C4959]/60 blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="space-y-6 flex flex-col items-center">
            <div
              className="mc-fade-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#1C4959]/70 backdrop-blur-md border border-[#138487]/40 text-xs font-medium text-[#C0DE9D]"
              style={{ animationDelay: '3.45s' }}
            >
              <CheckCircle2 className="w-4 h-4 text-[#C0DE9D] shrink-0" />
              <span>Centralized College Mentorship & Progress Platform</span>
            </div>

            <h1
              className="mc-fade-up text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.1] text-white"
              style={{ animationDelay: '3.65s' }}
            >
              Guide Students{' '}
              <span className="text-[#EEB96E] inline-block mc-star-float">✦</span>
              <br />
              With Top Mentors
            </h1>

            <p
              className="mc-fade-up text-sm sm:text-base text-slate-200/85 leading-relaxed max-w-2xl"
              style={{ animationDelay: '3.85s' }}
            >
              Maintain individual student profiles, schedule mentoring meetings, record weekly discussions, and monitor academic performance, goals, and feedback in one centralized platform.
            </p>

            <div
              className="mc-fade-up flex flex-wrap items-center justify-center gap-4 pt-2"
              style={{ animationDelay: '4.05s' }}
            >
              <button
                onClick={() => onEnterPortal('login')}
                className="px-7 py-3.5 rounded-xl bg-[#EEB96E] hover:bg-[#f3c683] text-[#0F2A3D] font-bold text-sm shadow-xl shadow-black/25 transition-all cursor-pointer"
              >
                {isAuthenticated ? 'Go to Dashboard' : needsSetup ? 'Initialize Admin' : 'Get Started'}
              </button>
              <a
                href="#modules"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#1C4959]/80 hover:bg-[#138487]/80 backdrop-blur-md border border-white/15 text-white font-semibold text-sm transition-all"
              >
                <span className="w-5 h-5 rounded-full bg-[#C0DE9D] text-[#0F2A3D] flex items-center justify-center">
                  <Play className="w-3 h-3 fill-[#0F2A3D] ml-0.5" />
                </span>
                How it works
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* WE ARE GROWING — 3 Palette Highlight Cards */}
      <section id="growing" className="relative py-12 border-t border-white/10 bg-[#133547]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-white mb-7">
            WE ARE GROWING
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div
              onClick={() => onEnterPortal('login')}
              className="rounded-3xl bg-[#C0DE9D] text-[#0F2A3D] p-6 shadow-xl flex flex-col justify-between min-h-[170px] cursor-pointer hover:-translate-y-1 transition-transform"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold uppercase tracking-tight">OUR STUDENTS</h3>
                <span className="w-9 h-9 rounded-full bg-[#0F2A3D] text-[#C0DE9D] flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#1C4959] mt-4">
                Individual 360° student profiles, semester marks, attendance tracking, and personal development goals.
              </p>
            </div>

            <div
              onClick={() => onEnterPortal('login')}
              className="rounded-3xl bg-[#EEB96E] text-[#0F2A3D] p-6 shadow-xl flex flex-col justify-between min-h-[170px] cursor-pointer hover:-translate-y-1 transition-transform"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold uppercase tracking-tight">MEETINGS & GOALS</h3>
                <span className="w-9 h-9 rounded-full bg-[#0F2A3D] text-[#EEB96E] flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#0F2A3D]/85 mt-4">
                Schedule In-Person or Online sessions, record mentor observations, and track follow-up action items.
              </p>
            </div>

            <div
              onClick={() => onEnterPortal('login')}
              className="rounded-3xl bg-[#138487] text-white p-6 shadow-xl flex flex-col justify-between min-h-[170px] cursor-pointer hover:-translate-y-1 transition-transform"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold uppercase tracking-tight">MENTORS</h3>
                <span className="w-9 h-9 rounded-full bg-[#0F2A3D] text-[#C0DE9D] flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
              <p className="text-xs sm:text-sm text-white/85 mt-4">
                {mentors.length > 0
                  ? `${mentors.length} faculty mentor(s) onboarded with custom profile photos & office hours.`
                  : 'Upload mentor photos, assign mentees, and generate printable student progress reports.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Modules Scroll Velocity Loop */}
      <section id="modules" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#EEB96E]">Platform Capabilities</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">All-in-One Mentorship Modules</h2>
          </div>
          <button
            onClick={() => onEnterPortal('login')}
            className="text-xs font-bold text-[#C0DE9D] hover:text-white cursor-pointer"
          >
            Open Portal →
          </button>
        </div>

        <ScrollVelocityModules items={modules} />
      </section>

      {/* Role Portals */}
      <section id="portals" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl bg-[#1C4959]/75 backdrop-blur-md border border-[#138487]/40 p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C0DE9D]">
              <UserCheck className="w-4 h-4" /> Admin • Faculty Mentor • Student
            </div>
            <h2 className="text-2xl font-extrabold text-white">Ready to enter your MentorConnect workspace?</h2>
            <p className="text-sm text-slate-200/80">
              Sign in to manage student profiles, upload mentor photos, schedule meetings, and export reports.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              onClick={() => onEnterPortal('login')}
              className="px-6 py-3 rounded-xl bg-[#EEB96E] hover:bg-[#f3c683] text-[#0F2A3D] font-bold text-sm shadow-lg cursor-pointer"
            >
              {needsSetup ? 'Admin Setup' : 'Sign In'}
            </button>
            {!needsSetup && (
              <button
                onClick={() => onEnterPortal('register')}
                className="px-6 py-3 rounded-xl bg-[#138487] hover:bg-[#17989b] text-white font-semibold text-sm cursor-pointer"
              >
                Student Sign Up
              </button>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-300/65">
        MentorConnect • Centralized College Mentorship & Student Progress Platform
      </footer>
    </div>
  );
}
