import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  Camera,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Shield,
  Target,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, getToken, setToken } from './api';
import { readAndResizeImage } from './imageUtils';
import { DashboardView } from './components/DashboardView';
import { FeedbackView } from './components/FeedbackView';
import { GoalsView } from './components/GoalsView';
import { LandingView } from './components/LandingView';
import { LoginView } from './components/LoginView';
import { MeetingsView } from './components/MeetingsView';
import { ReportsView } from './components/ReportsView';
import { ScheduleView } from './components/ScheduleView';
import { StudentDirectoryView } from './components/StudentDirectoryView';
import { UserManagementView } from './components/UserManagementView';
import { AnalyticsOverview, AuthUser, FeedbackItem, Goal, Meeting, ScheduledMeeting, StudentSummary } from './types';

type TabKey = 'dashboard' | 'students' | 'schedule' | 'meetings' | 'goals' | 'feedback' | 'reports' | 'users';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authScreen, setAuthScreen] = useState<'landing' | 'login' | 'register'>('landing');
  const [showLanding, setShowLanding] = useState(true);

  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [schedules, setSchedules] = useState<ScheduledMeeting[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);

  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  const loadAll = useCallback(async () => {
    const [st, mt, sc, gl, fb, an] = await Promise.all([
      apiFetch<StudentSummary[]>('/students'),
      apiFetch<Meeting[]>('/meetings'),
      apiFetch<ScheduledMeeting[]>('/schedules'),
      apiFetch<Goal[]>('/goals'),
      apiFetch<FeedbackItem[]>('/feedback'),
      apiFetch<AnalyticsOverview>('/reports/analytics'),
    ]);
    setStudents(st);
    setMeetings(mt);
    setSchedules(sc);
    setGoals(gl);
    setFeedbacks(fb);
    setAnalytics(an);
  }, []);

  useEffect(() => {
    apiFetch<{ needsSetup: boolean }>('/auth/setup-status')
      .then((res) => setNeedsSetup(res.needsSetup))
      .catch(() => setNeedsSetup(false));

    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiFetch<{ user: AuthUser }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        return loadAll();
      })
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, [loadAll]);

  const handleLogin = async (loggedUser: AuthUser) => {
    setUser(loggedUser);
    setNeedsSetup(false);
    setShowLanding(false);
    setActiveTab('dashboard');
    setSelectedStudentId(null);
    await loadAll();
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setSelectedStudentId(null);
    setAuthScreen('landing');
    setShowLanding(true);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#150a36] text-indigo-100 text-sm font-medium">
        Loading MentorConnect...
      </div>
    );
  }

  if (showLanding) {
    return (
      <LandingView
        needsSetup={needsSetup}
        isAuthenticated={Boolean(user)}
        userName={user?.name}
        onEnterPortal={(mode = 'login') => {
          if (user) {
            setShowLanding(false);
          } else {
            setAuthScreen(mode);
            setShowLanding(false);
          }
        }}
      />
    );
  }

  if (!user) {
    return (
      <LoginView
        initialMode={authScreen === 'register' ? 'register' : 'login'}
        onBack={() => {
          setAuthScreen('landing');
          setShowLanding(true);
        }}
        onSuccess={handleLogin}
      />
    );
  }

  const navItems: { key: TabKey; label: string; icon: React.ReactNode; roles: AuthUser['role'][]; color: string }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, roles: ['admin', 'mentor', 'student'], color: 'text-[#C0DE9D]' },
    {
      key: 'students',
      label: user.role === 'student' ? 'My 360° Profile' : 'Students & Academics',
      icon: <Users className="w-4 h-4" />,
      roles: ['admin', 'mentor', 'student'],
      color: 'text-[#C0DE9D]',
    },
    { key: 'schedule', label: 'Meeting Schedule', icon: <CalendarClock className="w-4 h-4" />, roles: ['admin', 'mentor', 'student'], color: 'text-[#EEB96E]' },
    { key: 'meetings', label: 'Meetings & Logs', icon: <MessageSquareText className="w-4 h-4" />, roles: ['admin', 'mentor', 'student'], color: 'text-[#C0DE9D]' },
    { key: 'goals', label: 'Goal Management', icon: <Target className="w-4 h-4" />, roles: ['admin', 'mentor', 'student'], color: 'text-[#EEB96E]' },
    { key: 'feedback', label: 'Feedback & Wellness', icon: <HeartHandshake className="w-4 h-4" />, roles: ['admin', 'mentor', 'student'], color: 'text-[#C0DE9D]' },
    { key: 'reports', label: 'Reports & Analytics', icon: <BarChart3 className="w-4 h-4" />, roles: ['admin', 'mentor', 'student'], color: 'text-[#EEB96E]' },
    { key: 'users', label: 'User Management', icon: <Shield className="w-4 h-4" />, roles: ['admin'], color: 'text-[#C0DE9D]' },
  ];

  const visibleNav = navItems.filter((item) => item.roles.includes(user.role));
  const currentNav = visibleNav.find((n) => n.key === activeTab);

  const rolePill =
    user.role === 'admin'
      ? 'bg-[#0F2A3D] text-[#EEB96E] border-[#0F2A3D]'
      : user.role === 'mentor'
      ? 'bg-[#138487] text-white border-[#138487]'
      : 'bg-[#C0DE9D] text-[#0F2A3D] border-[#9EC674]';

  const switchTab = (tab: TabKey) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (tab !== 'students') setSelectedStudentId(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F2F7F4] via-[#E9F2EE] to-[#E1ECE8] text-[#0F2A3D] flex flex-col md:flex-row relative overflow-x-hidden">
      {/* Subtle sage/teal ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-24 left-1/4 w-[650px] h-[450px] bg-gradient-to-br from-[#C0DE9D]/25 via-[#138487]/10 to-transparent -rotate-12 blur-2xl" />
        <div className="absolute -bottom-32 right-0 w-[520px] h-[420px] rounded-full bg-[#EEB96E]/15 blur-3xl" />
      </div>

      {/* Sidebar */}
      <aside className="no-print relative z-10 w-full md:w-64 bg-[#0F2A3D] text-white flex flex-col shrink-0 border-r border-[#1C4959] shadow-xl">
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#138487] to-[#1C4959] flex items-center justify-center shadow-lg border border-[#C0DE9D]/30">
              <GraduationCap className="w-5 h-5 text-[#EEB96E]" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight block leading-none text-white">
                Mentor<span className="text-[#EEB96E]">Connect</span>
              </span>
              <span className="text-[11px] text-[#C0DE9D]/80">Mentorship Portal</span>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 rounded-lg text-white hover:bg-white/10"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className={`p-3 space-y-1 flex-1 ${mobileMenuOpen ? 'block' : 'hidden md:block'}`}>
          {visibleNav.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => switchTab(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#EEB96E] text-[#0F2A3D] shadow-md'
                    : 'text-slate-200 hover:bg-[#1C4959] hover:text-white'
                }`}
              >
                <span className={active ? 'text-[#0F2A3D]' : item.color}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className={`p-4 border-t border-white/10 bg-black/20 ${mobileMenuOpen ? 'block' : 'hidden md:block'}`}>
          <div className="flex items-center gap-3 mb-3">
            <label className="relative group cursor-pointer shrink-0" title="Click to upload profile photo">
              {user.photo_url ? (
                <img
                  src={user.photo_url}
                  alt={user.name}
                  className="w-10 h-10 rounded-full object-cover border-2 border-indigo-400/60 shadow-sm"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 text-white font-bold text-xs flex items-center justify-center shadow-sm">
                  {user.avatar_initials}
                </div>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-yellow-400 text-slate-900 flex items-center justify-center shadow opacity-90 group-hover:scale-110 transition-transform">
                <Camera className="w-2.5 h-2.5" />
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const dataUrl = await readAndResizeImage(file, 480);
                  await apiFetch(`/users/${user.id}/photo`, {
                    method: 'PATCH',
                    body: JSON.stringify({ photo_url: dataUrl }),
                  });
                  setUser({ ...user, photo_url: dataUrl });
                }}
              />
            </label>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-indigo-200/70 capitalize truncate">
                {user.role} • {user.department}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Top Context Header */}
        <header className="no-print bg-white/85 backdrop-blur-md border-b border-[#1C4959]/15 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-[#138487] uppercase tracking-wider hidden sm:inline">
              MentorConnect
            </span>
            <span className="text-[#1C4959]/35 hidden sm:inline">/</span>
            <span className="text-sm font-bold text-[#0F2A3D]">{currentNav?.label || 'Workspace'}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowLanding(true)}
              className="px-3 py-1 rounded-lg text-xs font-semibold text-[#138487] hover:bg-[#E6F3EC] transition-colors cursor-pointer"
            >
              ← Main Website
            </button>
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold border capitalize ${rolePill}`}>
              {user.role} Account
            </span>
            <span className="hidden md:inline text-xs font-medium text-[#1C4959]">{user.department}</span>
          </div>
        </header>

        <main className="portal-theme flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              user={user}
              analytics={analytics}
              students={students}
              meetings={meetings}
              schedules={schedules}
              goals={goals}
              onOpenStudent={(id) => {
                setSelectedStudentId(id);
                setActiveTab('students');
              }}
              onNavigate={(tab) => switchTab(tab as TabKey)}
            />
          )}

          {activeTab === 'students' && (
            <StudentDirectoryView
              user={user}
              students={students}
              selectedStudentId={selectedStudentId}
              onSelectStudent={setSelectedStudentId}
              onRefresh={loadAll}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleView user={user} schedules={schedules} students={students} onRefresh={loadAll} />
          )}

          {activeTab === 'meetings' && (
            <MeetingsView user={user} meetings={meetings} students={students} onRefresh={loadAll} />
          )}

          {activeTab === 'goals' && <GoalsView user={user} goals={goals} students={students} onRefresh={loadAll} />}

          {activeTab === 'feedback' && (
            <FeedbackView user={user} feedbacks={feedbacks} students={students} onRefresh={loadAll} />
          )}

          {activeTab === 'reports' && <ReportsView user={user} analytics={analytics} students={students} />}

          {activeTab === 'users' && user.role === 'admin' && (
            <UserManagementView currentUserId={user.id} onRefresh={loadAll} />
          )}
        </main>
      </div>
    </div>
  );
}
