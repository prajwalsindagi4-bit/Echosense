import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';

function getPasswordStrength(pw: string) {
  if (!pw) return { score: 0, label: '', color: 'bg-[#E5DDD8]' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /\d/.test(pw)) score++;
  if (pw.length >= 12 && /[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  return { score: 3, label: 'Strong', color: 'bg-emerald-500' };
}

export default function AuthSlidingPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, loading: authLoading, signIn, signUp } = useAuth();
  const { notify } = useNotification();

  const [isSignUp, setIsSignUp] = useState(pathname === '/register');

  // Sync panel state if user navigates directly to /login or /register
  useEffect(() => {
    setIsSignUp(pathname === '/register');
  }, [pathname]);

  // Redirect authenticated user to dashboard
  useEffect(() => {
    if (!authLoading && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, authLoading, navigate]);

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Sign Up state
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  const strength = getPasswordStrength(regPassword);

  const switchMode = (toSignUp: boolean) => {
    setIsSignUp(toSignUp);
    setLoginError('');
    setRegErrors({});
    navigate(toSignUp ? '/register' : '/login', { replace: true });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Please enter both your email and password.');
      return;
    }

    setLoginSubmitting(true);
    try {
      const { error } = await signIn(loginEmail.trim(), loginPassword);
      if (error) {
        setLoginError(error.message || 'Invalid email or password.');
      } else {
        notify('success', 'Signed in', 'Welcome back to EchoSense.');
        navigate('/dashboard', { replace: true });
      }
    } catch (err: any) {
      setLoginError(err?.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const validateSignUp = () => {
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Name is required.';
    if (!regEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (regPassword.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (regPassword !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setRegErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignUp()) return;

    setRegSubmitting(true);
    try {
      const { error } = await signUp(regEmail.trim(), regPassword, fullName.trim());
      if (error) {
        setRegErrors({ form: error.message || 'Registration failed.' });
        notify('error', 'Registration failed', error.message);
      } else {
        setRegistered(true);
        notify('success', 'Account created', 'Check your email to verify your account.');
      }
    } catch (err: any) {
      setRegErrors({ form: err?.message || 'Unable to register.' });
    } finally {
      setRegSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#140A05] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle EchoSense Ambient Backdrop */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(81, 0, 0, 0.35) 0%, rgba(20, 10, 5, 0.98) 68%)',
        }}
      />

      {/* ══════ DESKTOP DUAL-PANEL SLIDING CARD (matches login/frame_001..029 aesthetic) ══════ */}
      <div className="relative z-10 hidden md:block w-full max-w-[860px] h-[560px] bg-white rounded-[30px] shadow-[0_28px_80px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* 1. Sign In Form Container (Left Half -> Slides Out When Sign Up Active) */}
        <div
          className={`absolute top-0 left-0 h-full w-1/2 flex flex-col items-center justify-center px-10 transition-all duration-700 ease-in-out ${
            isSignUp
              ? 'translate-x-full opacity-0 pointer-events-none z-10'
              : 'translate-x-0 opacity-100 pointer-events-auto z-20'
          }`}
        >
          <h1 className="text-3xl font-extrabold tracking-tight text-[#211306] mb-2">Sign In</h1>

          <p className="text-xs text-[#6B5B53] mb-5">Sign in With Email &amp; Password</p>

          <form onSubmit={handleLoginSubmit} className="w-full space-y-3">
            <input
              type="email"
              placeholder="Enter E-mail"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              autoComplete="email"
              required
              className="w-full px-4 py-3 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none focus:ring-2 focus:ring-[#9B2E41]/40"
            />
            <input
              type="password"
              placeholder="Enter Password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="w-full px-4 py-3 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none focus:ring-2 focus:ring-[#9B2E41]/40"
            />

            <div className="text-center pt-1">
              <Link
                to="/forgot-password"
                className="text-xs text-[#6B5B53] hover:text-[#9B2E41] transition-colors"
              >
                Forgot Password?
              </Link>
            </div>

            {loginError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 text-center">
                {loginError}
              </div>
            )}

            <div className="pt-2 flex justify-center">
              <button
                type="submit"
                disabled={loginSubmitting}
                className="px-11 py-2.5 rounded-lg bg-[#9B2E41] hover:bg-[#510000] text-white text-xs font-semibold uppercase tracking-[0.12em] transition-colors shadow-md cursor-pointer disabled:opacity-60"
              >
                {loginSubmitting ? 'Signing In...' : 'Sign In'}
              </button>
            </div>
          </form>
        </div>

        {/* 2. Create Account Form Container (Left Half Initially Hidden -> Slides Right Into View) */}
        <div
          className={`absolute top-0 left-0 h-full w-1/2 flex flex-col items-center justify-center px-10 transition-all duration-700 ease-in-out ${
            isSignUp
              ? 'translate-x-full opacity-100 pointer-events-auto z-20'
              : 'translate-x-0 opacity-0 pointer-events-none z-10'
          }`}
        >
          {registered ? (
            <div className="text-center space-y-4 max-w-xs">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[#211306]">Check your email</h2>
              <p className="text-xs text-[#6B5B53] leading-relaxed">
                We&apos;ve sent a verification link to{' '}
                <span className="font-semibold text-[#211306]">{regEmail}</span>. Verify your email
                before signing in.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRegistered(false);
                  switchMode(false);
                }}
                className="px-8 py-2.5 rounded-lg bg-[#9B2E41] hover:bg-[#510000] text-white text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer"
              >
                Go to Sign In
              </button>
            </div>
          ) : (
            <>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#211306] mb-2">
                Create Account
              </h1>

              <p className="text-xs text-[#6B5B53] mb-4">Register with E-mail</p>

              <form onSubmit={handleRegisterSubmit} className="w-full space-y-2.5">
                <div>
                  <input
                    type="text"
                    placeholder="Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none focus:ring-2 focus:ring-[#9B2E41]/40"
                  />
                  {regErrors.fullName && (
                    <p className="text-[11px] text-red-600 mt-0.5">{regErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <input
                    type="email"
                    placeholder="Enter E-mail"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    autoComplete="email"
                    required
                    className="w-full px-4 py-2.5 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none focus:ring-2 focus:ring-[#9B2E41]/40"
                  />
                  {regErrors.email && (
                    <p className="text-[11px] text-red-600 mt-0.5">{regErrors.email}</p>
                  )}
                </div>

                <div>
                  <input
                    type="password"
                    placeholder="Enter Password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                    className="w-full px-4 py-2.5 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none focus:ring-2 focus:ring-[#9B2E41]/40"
                  />
                  {regPassword && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 flex gap-1 h-1">
                        {[1, 2, 3].map((lvl) => (
                          <div
                            key={lvl}
                            className={`flex-1 rounded-full ${
                              strength.score >= lvl ? strength.color : 'bg-[#E5DDD8]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] text-[#6B5B53]">{strength.label}</span>
                    </div>
                  )}
                  {regErrors.password && (
                    <p className="text-[11px] text-red-600 mt-0.5">{regErrors.password}</p>
                  )}
                </div>

                <div>
                  <input
                    type="password"
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                    className="w-full px-4 py-2.5 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none focus:ring-2 focus:ring-[#9B2E41]/40"
                  />
                  {regErrors.confirmPassword && (
                    <p className="text-[11px] text-red-600 mt-0.5">{regErrors.confirmPassword}</p>
                  )}
                </div>

                {regErrors.form && (
                  <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 text-center">
                    {regErrors.form}
                  </div>
                )}

                <div className="pt-1.5 flex justify-center">
                  <button
                    type="submit"
                    disabled={regSubmitting}
                    className="px-11 py-2.5 rounded-lg bg-[#9B2E41] hover:bg-[#510000] text-white text-xs font-semibold uppercase tracking-[0.12em] transition-colors shadow-md cursor-pointer disabled:opacity-60"
                  >
                    {regSubmitting ? 'Creating...' : 'Sign Up'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* 3. Sliding Crimson-Wine Overlay Container (Matches Red Panel Wipe in login/frame_020..022) */}
        <div
          className={`absolute top-0 left-1/2 w-1/2 h-full overflow-hidden z-30 transition-all duration-700 ease-in-out ${
            isSignUp
              ? '-translate-x-full rounded-r-[26px]'
              : 'translate-x-0 rounded-l-[26px]'
          }`}
        >
          <div
            className={`relative -left-full w-[200%] h-full bg-gradient-to-br from-[#B5283F] via-[#8F1D32] to-[#510000] text-white transition-transform duration-700 ease-in-out flex ${
              isSignUp ? 'translate-x-1/2' : 'translate-x-0'
            }`}
          >
            {/* Left Overlay Panel (Shown when Create Account is active) */}
            <div
              className={`w-1/2 h-full flex flex-col items-center justify-center px-10 text-center transition-transform duration-700 ease-in-out ${
                isSignUp ? 'translate-x-0' : '-translate-x-[20%]'
              }`}
            >
              <h2 className="text-3xl font-extrabold tracking-tight text-white mb-3">
                Welcome to EchoSense
              </h2>
              <p className="text-xs sm:text-sm text-[#E3CBBF]/90 max-w-xs leading-relaxed mb-7">
                Sign in with your email and password to manage your sound awareness profiles.
              </p>
              <button
                type="button"
                onClick={() => switchMode(false)}
                className="px-10 py-2.5 rounded-lg border border-white/80 hover:bg-white hover:text-[#510000] text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </div>

            {/* Right Overlay Panel (Shown when Sign In is active) */}
            <div
              className={`w-1/2 h-full flex flex-col items-center justify-center px-10 text-center transition-transform duration-700 ease-in-out ${
                isSignUp ? 'translate-x-[20%]' : 'translate-x-0'
              }`}
            >
              <h2 className="text-3xl font-extrabold tracking-tight text-white mb-3">
                Hello, Listener
              </h2>
              <p className="text-xs sm:text-sm text-[#E3CBBF]/90 max-w-xs leading-relaxed mb-7">
                Sign up now and keep your audio awareness calm, private, and effortless.
              </p>
              <button
                type="button"
                onClick={() => switchMode(true)}
                className="px-10 py-2.5 rounded-lg border border-white/80 hover:bg-white hover:text-[#510000] text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ══════ MOBILE RESPONSIVE AUTH CARD (< md) ══════ */}
      <div className="relative z-10 md:hidden w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#9B2E41] to-[#510000] px-6 py-6 text-white text-center space-y-2">
          <h2 className="text-xl font-bold">
            {isSignUp ? 'Welcome to EchoSense' : 'Hello, Listener'}
          </h2>
          <p className="text-xs text-[#E3CBBF]/90">
            {isSignUp
              ? 'Already have an account? Switch to Sign In below.'
              : 'New to EchoSense? Switch to Create Account below.'}
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`px-5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                !isSignUp ? 'bg-white text-[#510000]' : 'border border-white/70 text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`px-5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                isSignUp ? 'bg-white text-[#510000]' : 'border border-white/70 text-white'
              }`}
            >
              Sign Up
            </button>
          </div>
        </div>

        <div className="p-6">
          {!isSignUp ? (
            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <h1 className="text-2xl font-extrabold text-[#211306] text-center mb-2">Sign In</h1>
              <input
                type="email"
                placeholder="Enter E-mail"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none"
              />
              <input
                type="password"
                placeholder="Enter Password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none"
              />
              <div className="text-right">
                <Link to="/forgot-password" className="text-xs text-[#9B2E41]">
                  Forgot Password?
                </Link>
              </div>
              {loginError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {loginError}
                </div>
              )}
              <button
                type="submit"
                disabled={loginSubmitting}
                className="w-full py-3 rounded-lg bg-[#9B2E41] hover:bg-[#510000] text-white text-xs font-semibold uppercase tracking-widest cursor-pointer"
              >
                {loginSubmitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          ) : registered ? (
            <div className="text-center py-6 space-y-3">
              <CheckCircle className="w-10 h-10 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-bold text-[#211306]">Check your email</h2>
              <p className="text-xs text-[#6B5B53]">
                Verification link sent to <span className="font-semibold">{regEmail}</span>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRegistered(false);
                  switchMode(false);
                }}
                className="w-full py-2.5 rounded-lg bg-[#9B2E41] text-white text-xs font-semibold uppercase"
              >
                Go to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <h1 className="text-2xl font-extrabold text-[#211306] text-center mb-2">
                Create Account
              </h1>
              <input
                type="text"
                placeholder="Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none"
              />
              {regErrors.fullName && <p className="text-xs text-red-600">{regErrors.fullName}</p>}
              <input
                type="email"
                placeholder="Enter E-mail"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none"
              />
              {regErrors.email && <p className="text-xs text-red-600">{regErrors.email}</p>}
              <input
                type="password"
                placeholder="Enter Password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none"
              />
              {regErrors.password && <p className="text-xs text-red-600">{regErrors.password}</p>}
              <input
                type="password"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none"
              />
              {regErrors.confirmPassword && (
                <p className="text-xs text-red-600">{regErrors.confirmPassword}</p>
              )}
              {regErrors.form && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {regErrors.form}
                </div>
              )}
              <button
                type="submit"
                disabled={regSubmitting}
                className="w-full py-3 rounded-lg bg-[#9B2E41] hover:bg-[#510000] text-white text-xs font-semibold uppercase tracking-widest cursor-pointer"
              >
                {regSubmitting ? 'Creating...' : 'Sign Up'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

