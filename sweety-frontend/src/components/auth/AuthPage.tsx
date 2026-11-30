'use client';

import { useState } from 'react';
import Link from 'next/link';

import {
  Activity,
  Mail,
  LockKeyhole,
  User,
  Eye,
  EyeOff,
  Droplet,
  ChartNoAxesColumnIncreasing,
  Heart,
  ArrowRight,
  ArrowLeft,
  LogIn,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';

import Logo from '@/components/common/Logo';
import { setAuth, saveUser, getUser } from '@/lib/storage';
import { authApi } from '@/lib/api';

function validatePasswordPolicy(pass: string): string {
  if (!pass) return 'Password is required.';
  if (pass.length !== 10) {
    return 'Password must be exactly 10 characters (can be a 10-digit mobile number or 10-char password with capital letter, number & special character).';
  }
  if (/^[0-9]{10}$/.test(pass)) {
    return '';
  }
  if (!/[A-Z]/.test(pass)) {
    return 'Password must contain at least one capital letter (A-Z).';
  }
  if (!/[0-9]/.test(pass)) {
    return 'Password must contain at least one number (0-9).';
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pass)) {
    return 'Password must contain at least one special character.';
  }
  return '';
}

// ============================================
// AUTH PAGE COMPONENT
// ============================================

export default function AuthPage({
  mode,
}: {
  mode: 'login' | 'signup';
}) {
  // Authentication Mode
  const signup = mode === 'signup';

  // View Mode: 'auth' (login / signup) or 'forgot' (forgot password flow)
  const [viewMode, setViewMode] = useState<'auth' | 'forgot'>('auth');
  const [forgotStep, setForgotStep] = useState<'email' | 'otp' | 'reset'>('email');

  // Form States (Login / Signup)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  // UI States (Login / Signup)
  const [show, setShow] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');

  // Forgot Password States
  const [forgotEmail, setForgotEmail] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [otpNotice, setOtpNotice] = useState('');

  // Top-Right Success Toast Notification State
  const [toast, setToast] = useState<{
    show: boolean;
    title: string;
    description: string;
  }>({
    show: false,
    title: '',
    description: '',
  });

  // Toast Helper Function
  function triggerToast(
    title: string,
    description: string,
    duration = 1800,
    onComplete?: () => void
  ) {
    setToast({ show: true, title, description });
    setTimeout(() => {
      setToast({ show: false, title: '', description: '' });
      if (onComplete) onComplete();
    }, duration);
  }

  // ============================================
  // AUTH SUBMISSION (LOGIN / SIGNUP)
  // ============================================

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    setError('');

    if (!email.includes('@')) {
      return setError('Please enter a valid email address.');
    }

    const passErr = validatePasswordPolicy(password);
    if (passErr) {
      return setError(passErr);
    }

    if (signup && password !== confirm) {
      return setError('Passwords do not match.');
    }

    // Call Backend API
    if (signup) {
      const res = await authApi.register(name, email, password);
      if (!res.success && res.error && !res.error.includes('Network request failed')) {
        return setError(res.error);
      }
      saveUser({ name, email });
    } else {
      const res = await authApi.login(email, password);
      if (!res.success && res.error && !res.error.includes('Network request failed')) {
        return setError(res.error);
      }
      if (res.success && res.data?.user) {
        saveUser({ name: res.data.user.name, email: res.data.user.email, avatar: res.data.user.avatar_url });
      }
    }

    setAuth(email);

    if (signup) {
      triggerToast(
        'Account created successfully!',
        'Welcome to Sweety! Redirecting to dashboard...',
        1800,
        () => {
          window.location.href = '/dashboard';
        }
      );
    } else {
      triggerToast(
        'Login successful!',
        'Welcome back! Redirecting to dashboard...',
        1800,
        () => {
          window.location.href = '/dashboard';
        }
      );
    }
  }

  // ============================================
  // FORGOT PASSWORD HANDLERS
  // ============================================

  // Step 1: Open Forgot Password Flow
  function handleStartForgot() {
    setError('');
    setForgotError('');
    setForgotEmail(email || '');
    setEnteredOtp('');
    setForgotStep('email');
    setViewMode('forgot');
  }

  // Step 1: Submit Email & Send OTP via Backend
  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setForgotError('');

    if (!forgotEmail.includes('@')) {
      return setForgotError('Please enter a valid email address.');
    }

    const res = await authApi.forgotPassword(forgotEmail);
    if (!res.success && res.error && !res.error.includes('Network request failed')) {
      return setForgotError(res.error);
    }

    setEnteredOtp('');
    setOtpNotice(`Verification code sent to ${forgotEmail}. Please check your inbox.`);
    setForgotStep('otp');
  }

  // Step 2: Verify 6-Digit OTP
  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setForgotError('');

    if (enteredOtp.trim().length !== 6) {
      return setForgotError('Please enter the full 6-digit OTP code.');
    }

    setForgotStep('reset');
  }

  // Step 3: Set New Password & Confirm
  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setForgotError('');

    const passErr = validatePasswordPolicy(newPassword);
    if (passErr) {
      return setForgotError(passErr);
    }

    if (newPassword !== confirmNewPassword) {
      return setForgotError('Passwords do not match.');
    }

    const res = await authApi.resetPassword(forgotEmail, enteredOtp.trim(), newPassword);
    if (!res.success && res.error && !res.error.includes('Network request failed')) {
      return setForgotError(res.error);
    }

    // Update stored user if matching email
    const existing = getUser();
    if (existing.email === forgotEmail) {
      saveUser({ ...existing });
    }

    // Trigger 2-second top-right popup toast
    triggerToast(
      'New password created!',
      'Redirecting to login...',
      2000,
      () => {
        setViewMode('auth');
        setForgotStep('email');
        setEmail(forgotEmail);
        setPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        // If currently on signup route, navigate to login
        if (signup) {
          window.location.href = '/';
        }
      }
    );
  }

  // ============================================
  // UI
  // ============================================

  return (
    <main className="soft-bg min-h-screen lg:h-screen lg:overflow-hidden flex items-center justify-center px-4 py-4 sm:px-6 relative">

      {/* ================================== */}
      {/* TOP-RIGHT SUCCESS TOAST POPUP */}
      {/* ================================== */}

      {toast.show && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-2xl border border-emerald-200">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 shrink-0">
            <CheckCircle2 size={24} />
          </div>

          <div>
            <h4 className="text-sm font-bold text-ink">
              {toast.title}
            </h4>
            <p className="text-xs text-slate-500">
              {toast.description}
            </p>
          </div>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-6xl items-center gap-6 lg:gap-10 lg:grid-cols-[1fr_1.05fr]">

        {/* ================================== */}
        {/* LEFT SECTION */}
        {/* ================================== */}

        <section className="hidden lg:block">

          <Logo compact />

          {/* Hero Content */}

          <div className="mt-5 max-w-lg">

            <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight text-ink">
              Take Control of{' '}
              <span className="text-teal-500">
                Your Health
              </span>
            </h1>

            <p className="mt-2 text-sm xl:text-base text-slate-600">
              Track your blood sugar, monitor your progress
              and live a healthier life.
            </p>

          </div>

          {/* Blood Glucose Illustration */}

          <div className="relative mt-6 flex h-40 xl:h-44 items-center justify-center">

            <div className="absolute h-36 w-[85%] rounded-[45%] bg-sky-100" />

            <div className="relative flex items-center gap-6">

              {/* Glucose Card */}

              <div className="rounded-2xl border-4 border-blue-500 bg-white p-4 text-center shadow-lg">

                <Droplet
                  className="mx-auto text-blue-500"
                  size={26}
                />

                <div className="mt-1 text-3xl xl:text-4xl font-extrabold text-ink">
                  98
                </div>

                <b className="text-xs text-slate-500">mg/dL</b>

              </div>

              {/* Activity Card */}

              <div className="rounded-2xl bg-white p-4 shadow-lg">

                <Activity
                  size={46}
                  className="text-teal-500"
                />

                <div className="mt-2 space-y-2">

                  {[1, 2, 3].map((x) => (
                    <div
                      key={x}
                      className="h-2 w-20 rounded-full bg-sky-100"
                    />
                  ))}

                </div>

              </div>

            </div>

          </div>

          {/* Features */}

          <div className="mt-5 grid grid-cols-3 text-center">

            {[
              { I: Droplet, t: 'Track Readings' },
              {
                I: ChartNoAxesColumnIncreasing,
                t: 'View Reports',
              },
              { I: Heart, t: 'Stay Healthy' },
            ].map(({ I, t }) => (

              <div
                key={t}
                className="flex flex-col items-center gap-1.5 border-r border-slate-200 last:border-0"
              >

                <I
                  className="text-teal-500"
                  size={22}
                />

                <span className="text-xs font-semibold text-slate-700">
                  {t}
                </span>

              </div>

            ))}

          </div>

        </section>

        {/* ================================== */}
        {/* RIGHT SECTION - AUTH & FORGOT FORMS */}
        {/* ================================== */}

        <section className="panel mx-auto w-full max-w-md p-5 sm:p-6 lg:p-7 shadow-xl">

          {/* Mobile Logo */}

          <div className="mb-4 flex justify-center lg:hidden">
            <Logo compact />
          </div>

          {/* ======================================================== */}
          {/* VIEW MODE 1: LOGIN / SIGNUP */}
          {/* ======================================================== */}

          {viewMode === 'auth' && (
            <>
              {/* Header Icon */}

              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl brand-gradient text-white shadow-md">
                <HeartPulseIcon />
              </div>

              {/* Heading */}

              <h2 className="text-center text-2xl font-extrabold text-ink">
                {signup ? 'Create Account' : 'Welcome Back!'}
              </h2>

              <p className="mt-1 text-center text-xs text-slate-500">
                {signup
                  ? 'Start your healthier journey with Sweety'
                  : 'Login to continue your health journey'}
              </p>

              {/* Auth Form */}

              <form
                suppressHydrationWarning
                onSubmit={submit}
                className={`mt-4 ${signup ? 'space-y-2.5' : 'space-y-3'}`}
              >

                {/* Full Name - Signup Only */}

                {signup && (
                  <label className="block text-xs font-bold text-slate-700">

                    Full Name

                    <span className="relative mt-1 block">

                      <User
                        className="absolute left-3.5 top-2.5 text-slate-400"
                        size={17}
                      />

                      <input
                        suppressHydrationWarning
                        className="field !py-2 !pl-11 !pr-4 text-sm rounded-xl"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your full name"
                        required
                      />

                    </span>

                  </label>
                )}

                {/* Email Address */}

                <label className="block text-xs font-bold text-slate-700">

                  Email Address

                  <span className="relative mt-1 block">

                    <Mail
                      className="absolute left-3.5 top-2.5 text-slate-400"
                      size={17}
                    />

                    <input
                      suppressHydrationWarning
                      className="field !py-2 !pl-11 !pr-4 text-sm rounded-xl"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      required
                    />

                  </span>

                </label>

                {/* Password */}

                <label className="block text-xs font-bold text-slate-700">

                  Password

                  <span className="relative mt-1 block">

                    <LockKeyhole
                      className="absolute left-3.5 top-2.5 text-slate-400"
                      size={17}
                    />

                    <input
                      suppressHydrationWarning
                      className="field !py-2 !pl-11 !pr-11 text-sm rounded-xl"
                      type={show ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                    />

                    {/* Show / Hide Password */}

                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() => setShow(!show)}
                      className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {show ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>

                  </span>

                </label>

                {/* Confirm Password - Signup Only */}

                {signup && (
                  <label className="block text-xs font-bold text-slate-700">

                    Confirm Password

                    <span className="relative mt-1 block">

                      <LockKeyhole
                        className="absolute left-3.5 top-2.5 text-slate-400"
                        size={17}
                      />

                      <input
                        suppressHydrationWarning
                        className="field !py-2 !pl-11 !pr-11 text-sm rounded-xl"
                        type={showConfirm ? 'text' : 'password'}
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        placeholder="Confirm your password"
                        required
                      />

                      {/* Show / Hide Confirm Password */}

                      <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() => setShowConfirm(!showConfirm)}
                        className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>

                    </span>

                  </label>
                )}

                {/* Remember Me / Forgot Password */}

                {!signup && (
                  <div className="flex justify-between items-center text-xs pt-0.5">

                    <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                      <input
                        suppressHydrationWarning
                        type="checkbox"
                        className="rounded text-blue-600"
                      />
                      Remember Me
                    </label>

                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={handleStartForgot}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      Forgot Password?
                    </button>

                  </div>
                )}

                {/* Error Message */}

                {error && (
                  <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-600">
                    {error}
                  </p>
                )}

                {/* Submit Button */}

                <button
                  suppressHydrationWarning
                  className="btn-primary flex w-full items-center justify-center gap-2 !py-2.5 text-sm font-bold shadow-md"
                >

                  {signup ? 'Create Account' : 'Login'}

                  <LogIn size={17} />

                </button>

              </form>

              {/* Login / Signup Navigation */}

              <div className="my-3 flex items-center gap-3 text-xs text-slate-400">

                <div className="h-px flex-1 bg-slate-200" />

                or

                <div className="h-px flex-1 bg-slate-200" />

              </div>

              <p className="text-center text-xs text-slate-600">

                {signup
                  ? 'Already have an account?'
                  : 'Don’t have an account?'}

                <Link
                  className="ml-1.5 font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5"
                  href={signup ? '/' : '/signup'}
                >

                  {signup ? 'Login' : 'Sign Up'}

                  <ArrowRight
                    size={14}
                  />

                </Link>

              </p>
            </>
          )}

          {/* ======================================================== */}
          {/* VIEW MODE 2: FORGOT PASSWORD FLOW */}
          {/* ======================================================== */}

          {viewMode === 'forgot' && (
            <>
              {/* Header Icon */}

              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl brand-gradient text-white shadow-md">
                {forgotStep === 'reset' ? (
                  <LockKeyhole size={22} />
                ) : (
                  <KeyRound size={22} />
                )}
              </div>

              {/* Heading */}

              <h2 className="text-center text-2xl font-extrabold text-ink">
                {forgotStep === 'email' && 'Forgot Password?'}
                {forgotStep === 'otp' && 'Verify 6-Digit OTP'}
                {forgotStep === 'reset' && 'Set New Password'}
              </h2>

              <p className="mt-1 text-center text-xs text-slate-500">
                {forgotStep === 'email' &&
                  'Enter your email address to receive a 6-digit OTP code.'}
                {forgotStep === 'otp' &&
                  `Enter the 6-digit verification code sent to ${forgotEmail}`}
                {forgotStep === 'reset' &&
                  'Enter and confirm your new password below.'}
              </p>

              {/* OTP Notice */}
              {forgotStep === 'otp' && otpNotice && (
                <div className="mt-3 rounded-xl bg-blue-50 border border-blue-100 p-2.5 text-xs text-blue-700 flex items-center gap-2">
                  <KeyRound size={16} className="text-blue-600 shrink-0" />
                  <span>{otpNotice}</span>
                </div>
              )}

              {/* Validation Error Message */}

              {forgotError && (
                <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-600">
                  {forgotError}
                </p>
              )}

              {/* ---------------------------------------------------- */}
              {/* STEP 1: ENTER EMAIL */}
              {/* ---------------------------------------------------- */}

              {forgotStep === 'email' && (
                <form
                  suppressHydrationWarning
                  onSubmit={handleSendOtp}
                  className="mt-4 space-y-3"
                >

                  <label className="block text-xs font-bold text-slate-700">

                    Registered Email Address

                    <span className="relative mt-1 block">

                      <Mail
                        className="absolute left-3.5 top-2.5 text-slate-400"
                        size={17}
                      />

                      <input
                        suppressHydrationWarning
                        className="field !py-2 !pl-11 !pr-4 text-sm rounded-xl"
                        type="email"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="Enter your email address"
                        required
                      />

                    </span>

                  </label>

                  <button
                    suppressHydrationWarning
                    className="btn-primary flex w-full items-center justify-center gap-2 !py-2.5 text-sm font-bold shadow-md"
                  >
                    Send 6-Digit OTP
                    <ArrowRight size={16} />
                  </button>

                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={() => {
                      setViewMode('auth');
                      setForgotError('');
                    }}
                    className="flex w-full items-center justify-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600 mt-2"
                  >
                    <ArrowLeft size={14} />
                    Back to Login
                  </button>

                </form>
              )}

              {/* ---------------------------------------------------- */}
              {/* STEP 2: ENTER 6-DIGIT OTP */}
              {/* ---------------------------------------------------- */}

              {forgotStep === 'otp' && (
                <form
                  suppressHydrationWarning
                  onSubmit={handleVerifyOtp}
                  className="mt-4 space-y-3"
                >

                  <label className="block text-xs font-bold text-slate-700 text-center">

                    Enter 6-Digit OTP

                    <span className="relative mt-2 block">

                      <KeyRound
                        className="absolute left-3.5 top-2.5 text-slate-400"
                        size={17}
                      />

                      <input
                        suppressHydrationWarning
                        className="field !py-2 !pl-11 !pr-4 text-center text-lg font-bold tracking-[0.4em] rounded-xl"
                        type="text"
                        maxLength={6}
                        value={enteredOtp}
                        onChange={(e) =>
                          setEnteredOtp(e.target.value.replace(/\D/g, ''))
                        }
                        placeholder="••••••"
                        autoFocus
                        required
                      />

                    </span>

                  </label>

                  <button
                    suppressHydrationWarning
                    className="btn-primary flex w-full items-center justify-center gap-2 !py-2.5 text-sm font-bold shadow-md"
                  >
                    Verify OTP
                    <ArrowRight size={16} />
                  </button>

                  <div className="flex justify-between items-center text-xs mt-2 text-slate-500">

                    <button
                      type="button"
                      onClick={() => setForgotStep('email')}
                      className="hover:text-blue-600"
                    >
                      ← Change Email
                    </button>

                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      Resend OTP
                    </button>

                  </div>

                </form>
              )}

              {/* ---------------------------------------------------- */}
              {/* STEP 3: NEW PASSWORD & CONFIRM */}
              {/* ---------------------------------------------------- */}

              {forgotStep === 'reset' && (
                <form
                  suppressHydrationWarning
                  onSubmit={handleResetPassword}
                  className="mt-4 space-y-3"
                >

                  {/* New Password */}

                  <label className="block text-xs font-bold text-slate-700">

                    New Password

                    <span className="relative mt-1 block">

                      <LockKeyhole
                        className="absolute left-3.5 top-2.5 text-slate-400"
                        size={17}
                      />

                      <input
                        suppressHydrationWarning
                        className="field !py-2 !pl-11 !pr-11 text-sm rounded-xl"
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password (min. 6 chars)"
                        required
                      />

                      <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        {showNewPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>

                    </span>

                  </label>

                  {/* Confirm New Password */}

                  <label className="block text-xs font-bold text-slate-700">

                    Confirm New Password

                    <span className="relative mt-1 block">

                      <LockKeyhole
                        className="absolute left-3.5 top-2.5 text-slate-400"
                        size={17}
                      />

                      <input
                        suppressHydrationWarning
                        className="field !py-2 !pl-11 !pr-11 text-sm rounded-xl"
                        type={showConfirmNewPassword ? 'text' : 'password'}
                        value={confirmNewPassword}
                        onChange={(e) =>
                          setConfirmNewPassword(e.target.value)
                        }
                        placeholder="Confirm new password"
                        required
                      />

                      <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() =>
                          setShowConfirmNewPassword(!showConfirmNewPassword)
                        }
                        className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        {showConfirmNewPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>

                    </span>

                  </label>

                  {/* Submit Button */}

                  <button
                    suppressHydrationWarning
                    className="btn-primary flex w-full items-center justify-center gap-2 !py-2.5 text-sm font-bold shadow-md"
                  >
                    Set New Password
                    <CheckCircle2 size={17} />
                  </button>

                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={() => {
                      setViewMode('auth');
                      setForgotError('');
                    }}
                    className="flex w-full items-center justify-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600 mt-2"
                  >
                    <ArrowLeft size={14} />
                    Cancel & Back to Login
                  </button>

                </form>
              )}
            </>
          )}

        </section>

      </div>

    </main>
  );
}

// ============================================
// HEART PULSE ICON COMPONENT
// ============================================

function HeartPulseIcon() {
  return <Activity size={22} />;
}


