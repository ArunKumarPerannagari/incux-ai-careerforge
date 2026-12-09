import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react';
import { IncuXLogo } from '../../components/brand/IncuXLogo';
import { Button, Card, Input, Badge } from '../../components/ui/Primitives';
import { apiRequest, ApiError } from '../../lib/api';
import { useAuth, AuthUser } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function StudentLoginPage() {
  const navigate = useNavigate();
  const { refreshAuth, setUserDirect } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ user: AuthUser }>('/auth/student/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setUserDirect(data.user);
      await refreshAuth();
      toast('Signed in successfully', 'success');
      navigate(data.user.onboardingCompleted ? '/dashboard' : '/onboarding');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 bg-grid-pattern dark:bg-[#050814]">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <IncuXLogo size={38} />
          </Link>
          <h1 className="mt-5 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Student Portal Sign In
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Access your personalized placement readiness workspace
          </p>
        </div>

        <Card className="p-6 sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                {error}
              </div>
            )}
            <Input
              label="Email Address"
              type="email"
              required
              autoComplete="email"
              placeholder="you@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-[33px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <Link to="/forgot-password" className="font-medium text-indigo-500 hover:text-indigo-400">
                Forgot password?
              </Link>
              <button
                type="button"
                onClick={() => {
                  setEmail('aarav.sharma@example.edu');
                  setPassword('StudentForge!2026');
                }}
                className="font-medium text-violet-500 hover:text-violet-400"
              >
                Fill Demo Student
              </button>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Sign In <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            New to IncuX AI CareerForge?{' '}
            <Link to="/register" className="font-semibold text-indigo-500 hover:text-indigo-400">
              Create student account
            </Link>
            <div className="mt-2">
              Placement Administrator?{' '}
              <Link to="/admin/login" className="font-semibold text-slate-700 underline dark:text-slate-300">
                Admin Login
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function StudentRegisterPage() {
  const navigate = useNavigate();
  const { refreshAuth, setUserDirect } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ user: AuthUser }>('/auth/student/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password }),
      });
      setUserDirect(data.user);
      await refreshAuth();
      toast('Account created! Complete your onboarding.', 'success');
      navigate('/onboarding');
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        const firstMsg = Object.values(err.details).flat()[0];
        setError(String(firstMsg || err.message));
      } else {
        setError(err instanceof ApiError ? err.message : 'Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 bg-grid-pattern dark:bg-[#050814]">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <IncuXLogo size={38} />
          </Link>
          <h1 className="mt-5 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Create Student Account
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Start tracking skills, assessments, interviews, and readiness
          </p>
        </div>

        <Card className="p-6 sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                {error}
              </div>
            )}
            <Input
              label="Full Name"
              required
              placeholder="e.g. Ananya Kulkarni"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Email Address"
              type="email"
              required
              placeholder="you@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-[33px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Password requires at least 8 characters, one uppercase letter, and one digit.
            </p>
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Create Account & Continue <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-indigo-500 hover:text-indigo-400">
              Sign in here
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; devResetToken?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
      if (res.devResetToken) setDevToken(res.devResetToken);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Unable to process reset request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-[#050814]">
      <Card className="w-full max-w-md space-y-4 p-6">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-indigo-500" />
          <h1 className="font-display text-xl font-bold">Reset Password</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Account Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@college.edu"
          />
          <Button type="submit" className="w-full" loading={loading}>
            Request Reset Token
          </Button>
        </form>
        {message && <p className="text-xs text-emerald-500">{message}</p>}
        {devToken && (
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs">
            <p className="font-semibold text-indigo-400">Local Dev Preview Token:</p>
            <code className="mt-1 block break-all font-mono text-[11px]">{devToken}</code>
            <Link to={`/reset-password?token=${devToken}`} className="mt-2 inline-block font-semibold text-indigo-400 underline">
              Proceed to Reset Password
            </Link>
          </div>
        )}
        <Link to="/login" className="block text-center text-xs text-slate-500 hover:text-indigo-500">
          Back to Sign In
        </Link>
      </Card>
    </div>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const params = new URLSearchParams(window.location.search);
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      toast('Password updated! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-[#050814]">
      <Card className="w-full max-w-md space-y-4 p-6">
        <h1 className="font-display text-xl font-bold">Choose a New Password</h1>
        {error && <p className="text-xs text-rose-500">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Reset Token" required value={token} onChange={(e) => setToken(e.target.value)} />
          <Input
            label="New Password"
            type="password"
            required
            placeholder="Min 8 chars, 1 uppercase, 1 digit"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" className="w-full" loading={loading}>
            Update Password
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { refreshAuth, setUserDirect } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ user: AuthUser }>('/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setUserDirect(data.user);
      await refreshAuth();
      toast('Administrator session verified', 'success');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Admin authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 bg-grid-pattern dark:bg-[#050814]">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <IncuXLogo size={38} />
          </Link>
          <div className="mt-4 flex justify-center">
            <Badge variant="violet">
              <ShieldCheck className="h-3.5 w-3.5" /> Protected Administrator Portal
            </Badge>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Administrator Sign In
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Authorized placement officers and curriculum administrators only
          </p>
        </div>

        <Card className="border-violet-500/25 p-6 sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                {error}
              </div>
            )}
            <Input
              label="Administrator Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@incux.ai"
            />
            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-[33px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@incux.ai');
                  setPassword('AdminForge!2026');
                }}
                className="text-xs font-medium text-violet-500 hover:text-violet-400"
              >
                Fill Demo Admin
              </button>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Access Admin Console <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-slate-500 dark:border-slate-800">
            Student?{' '}
            <Link to="/login" className="font-semibold text-indigo-500 hover:text-indigo-400">
              Go to Student Login
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
