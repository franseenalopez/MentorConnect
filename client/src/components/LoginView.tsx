import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { apiFetch, setToken } from '../api';
import { AuthUser } from '../types';

export function LoginView({
  initialMode = 'login',
  onBack,
  onSuccess,
}: {
  initialMode?: 'login' | 'register';
  onBack?: () => void;
  onSuccess: (user: AuthUser) => void;
}) {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [department, setDepartment] = useState('Computer Science');
  const [rollNumber, setRollNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ needsSetup: boolean }>('/auth/setup-status')
      .then((res) => setNeedsSetup(res.needsSetup))
      .catch(() => setNeedsSetup(false))
      .finally(() => setCheckingSetup(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = needsSetup
        ? '/auth/setup-admin'
        : mode === 'login'
        ? '/auth/login'
        : '/auth/register';

      const body = needsSetup
        ? { name, email, password, department }
        : mode === 'login'
        ? { email, password }
        : { name, email, password, department, roll_number: rollNumber };

      const res = await apiFetch<{ token: string; user: AuthUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0F2A3D] text-white flex items-center justify-center p-4 sm:p-6">
      {/* Diagonal Teal Light Beams */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-[700px] h-[500px] bg-gradient-to-br from-[#138487]/30 via-[#1C4959]/25 to-transparent -rotate-12 blur-xl" />
        <div className="absolute top-1/4 left-1/4 w-[650px] h-[420px] bg-gradient-to-br from-[#138487]/20 via-[#C0DE9D]/5 to-transparent -rotate-12" />
        <div className="absolute -bottom-32 right-0 w-[560px] h-[480px] rounded-full bg-[#1C4959]/60 blur-3xl" />
      </div>

      <div className="relative w-full max-w-[460px]">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C0DE9D] hover:text-[#EEB96E] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Website
          </button>
        )}

        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#138487] to-[#1C4959] text-[#EEB96E] shadow-xl mb-3 border border-[#C0DE9D]/25">
            <GraduationCap className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Mentor<span className="text-[#EEB96E]">Connect</span>
          </h1>
          <p className="text-xs font-medium text-[#C0DE9D]/85 mt-1.5">
            College Mentorship & Student Progress Platform
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-[#1C4959]/90 backdrop-blur-xl rounded-3xl border border-[#138487]/40 shadow-2xl shadow-black/45 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-[#138487] via-[#C0DE9D] to-[#EEB96E]" />
          <div className="p-7 sm:p-8">
            {checkingSetup ? (
              <div className="py-12 text-center text-sm text-slate-200">Checking system status...</div>
            ) : (
              <>
                {!needsSetup ? (
                  <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#0F2A3D]/70 border border-white/10 mb-6">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                      }}
                      className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        mode === 'login'
                          ? 'bg-[#EEB96E] text-[#0F2A3D] shadow-sm'
                          : 'text-slate-200 hover:text-white'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError('');
                      }}
                      className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        mode === 'register'
                          ? 'bg-[#EEB96E] text-[#0F2A3D] shadow-sm'
                          : 'text-slate-200 hover:text-white'
                      }`}
                    >
                      Student Sign Up
                    </button>
                  </div>
                ) : (
                  <div className="mb-5 p-3.5 rounded-2xl bg-[#0F2A3D]/60 border border-[#C0DE9D]/30 text-[#C0DE9D] text-xs flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#EEB96E] shrink-0 mt-0.5" />
                    <span>
                      <strong>Initial Admin Setup:</strong> Create the first administrator account to begin managing faculty mentors and students.
                    </span>
                  </div>
                )}

                <div className="mb-5">
                  <h2 className="text-xl font-bold text-white">
                    {needsSetup
                      ? 'Create Admin Account'
                      : mode === 'login'
                      ? 'Welcome back'
                      : 'Create student account'}
                  </h2>
                  <p className="text-xs text-slate-200/75 mt-1">
                    {needsSetup
                      ? 'Set up your institution administrator credentials'
                      : mode === 'login'
                      ? 'Access your personalized mentorship workspace'
                      : 'Register to connect with your faculty mentor'}
                  </p>
                </div>

                {error && (
                  <div className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-300/40 text-rose-100 text-xs font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {(needsSetup || mode === 'register') && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-100 mb-1.5">Full Name</label>
                        <div className="relative">
                          <User className="w-4 h-4 text-[#C0DE9D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={needsSetup ? 'e.g., Dr. Rajeshwari Nair' : 'e.g., Diya Nair'}
                            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0F2A3D]/65 text-sm text-white placeholder-slate-300/45 focus:bg-[#0F2A3D] focus:outline-none focus:ring-2 focus:ring-[#EEB96E]/40 focus:border-[#EEB96E] transition-all"
                          />
                        </div>
                      </div>

                      <div className={`grid ${needsSetup ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                        <div>
                          <label className="block text-xs font-semibold text-slate-100 mb-1.5">Department</label>
                          <div className="relative">
                            <Building2 className="w-4 h-4 text-[#C0DE9D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              required
                              value={department}
                              onChange={(e) => setDepartment(e.target.value)}
                              placeholder="Computer Science"
                              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0F2A3D]/65 text-sm text-white placeholder-slate-300/45 focus:bg-[#0F2A3D] focus:outline-none focus:ring-2 focus:ring-[#EEB96E]/40 focus:border-[#EEB96E] transition-all"
                            />
                          </div>
                        </div>
                        {!needsSetup && (
                          <div>
                            <label className="block text-xs font-semibold text-slate-100 mb-1.5">Roll Number</label>
                            <div className="relative">
                              <Hash className="w-4 h-4 text-[#C0DE9D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                              <input
                                value={rollNumber}
                                onChange={(e) => setRollNumber(e.target.value)}
                                placeholder="CS26B140"
                                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0F2A3D]/65 text-sm text-white placeholder-slate-300/45 focus:bg-[#0F2A3D] focus:outline-none focus:ring-2 focus:ring-[#EEB96E]/40 focus:border-[#EEB96E] transition-all"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-100 mb-1.5">College Email</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#C0DE9D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@college.edu"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0F2A3D]/65 text-sm text-white placeholder-slate-300/45 focus:bg-[#0F2A3D] focus:outline-none focus:ring-2 focus:ring-[#EEB96E]/40 focus:border-[#EEB96E] transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-100 mb-1.5">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#C0DE9D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-white/15 bg-[#0F2A3D]/65 text-sm text-white placeholder-slate-300/45 focus:bg-[#0F2A3D] focus:outline-none focus:ring-2 focus:ring-[#EEB96E]/40 focus:border-[#EEB96E] transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 py-3 px-4 rounded-xl bg-[#EEB96E] hover:bg-[#f3c683] text-[#0F2A3D] font-bold text-sm shadow-xl shadow-black/25 flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
                  >
                    <span>
                      {loading
                        ? 'Please wait...'
                        : needsSetup
                        ? 'Create Admin & Continue'
                        : mode === 'login'
                        ? 'Sign In'
                        : 'Create Student Account'}
                    </span>
                    {!loading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {/* Role Badges */}
        <div className="mt-5 flex items-center justify-center gap-2 flex-wrap">
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#C0DE9D] text-[#0F2A3D]">
            Admin Portal
          </span>
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#138487] text-white">
            Faculty Mentor
          </span>
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#EEB96E] text-[#0F2A3D]">
            Student Workspace
          </span>
        </div>
      </div>
    </div>
  );
}
