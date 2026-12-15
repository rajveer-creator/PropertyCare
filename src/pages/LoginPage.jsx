import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  LogOut,
} from 'lucide-react';
import { BrandMark } from '../components/common/BrandMark';
import { Button } from '../components/common/Button';
import { getDashboardPath, useAuth } from '../hooks/useAuth';
import { formatRole } from '../utils/labels';

const ROLE_HINTS = {
  manager: {
    expectedRole: 'PROPERTY_MANAGER',
    title: 'Manager Sign In',
    subtitle: 'Sign in to manage buildings, residents, and repair staff.',
  },
  worker: {
    expectedRole: 'WORKER',
    title: 'Repair Staff Sign In',
    subtitle: 'Sign in to view your assigned jobs and update repair progress.',
  },
  tenant: {
    expectedRole: 'TENANT',
    title: 'Resident Sign In',
    subtitle: 'Sign in to request repairs and track updates for your building.',
  },
};

/**
 * Role-aware sign-in page connected to POST /api/v1/auth/login.
 * Query parameter `?role=` is strictly a UI hint and never grants permissions.
 */
export function LoginPage() {
  const { user, isLoading, login, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const roleParam = searchParams.get('role')?.toLowerCase() || '';
  const roleHint = ROLE_HINTS[roleParam] || null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [mismatchUser, setMismatchUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Only auto-redirect an existing session when no conflicting role hint was requested
  useEffect(() => {
    if (isLoading || !user) return;

    const targetPath = getDashboardPath(user.role);
    if (targetPath === '/login') return;

    if (!roleHint || user.role === roleHint.expectedRole) {
      navigate(targetPath, { replace: true });
    }
  }, [user, isLoading, roleHint, navigate]);

  const activeMismatch =
    mismatchUser ||
    (user && roleHint && user.role !== roleHint.expectedRole ? user : null);

  const handleSwitchAccount = async () => {
    setError('');
    setMismatchUser(null);
    await logout();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMismatchUser(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: trimmedEmail, password });
      const destination = getDashboardPath(loggedInUser?.role);

      if (!loggedInUser?.role || destination === '/login') {
        await logout();
        setError('Your account role is not recognized. Please contact support.');
        return;
      }

      if (roleHint && loggedInUser.role !== roleHint.expectedRole) {
        setMismatchUser(loggedInUser);
        setError(
          `This account is registered as ${formatRole(
            loggedInUser.role
          )}, not ${formatRole(roleHint.expectedRole)}.`
        );
        return;
      }

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-stone-50 px-4 py-14 text-navy-900">
      <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-8 shadow-surface">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>

        <div className="mt-6">
          <BrandMark tone="light" />
          {roleHint && (
            <span className="mt-4 inline-block rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-electric-600">
              {formatRole(roleHint.expectedRole)} Portal
            </span>
          )}
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-navy-900">
            {roleHint ? roleHint.title : 'Sign in to PropertyCare'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {roleHint
              ? roleHint.subtitle
              : 'Use your account to open your Resident, Manager, or Repair Staff workspace.'}
          </p>
        </div>

        {/* Role Mismatch Banner (existing session or wrong-role login) */}
        {activeMismatch && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
          >
            <p className="font-semibold">
              Signed in as {formatRole(activeMismatch.role)} ({activeMismatch.email})
            </p>
            <p className="mt-1 text-amber-800">
              {roleHint
                ? `You requested ${roleHint.title}, which requires a ${formatRole(
                    roleHint.expectedRole
                  )} account.`
                : 'Your account belongs to a different workspace.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() =>
                  navigate(getDashboardPath(activeMismatch.role), {
                    replace: true,
                  })
                }
              >
                Open {formatRole(activeMismatch.role)} Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline-light"
                size="sm"
                onClick={handleSwitchAccount}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out &amp; switch
              </Button>
            </div>
          </div>
        )}

        {error && !activeMismatch && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {!activeMismatch && (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-navy-900"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-navy-900"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 pr-10 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-navy-900"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting}
              className="w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Signing in...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  {roleHint ? roleHint.title : 'Sign in'}
                </>
              )}
            </Button>
          </form>
        )}

        {/* Quick Role Portal Links */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-stone-100 pt-5 text-xs text-slate-500">
          <Link to="/login?role=tenant" className="hover:text-navy-900">
            Resident
          </Link>
          <span>&bull;</span>
          <Link to="/login?role=manager" className="hover:text-navy-900">
            Manager
          </Link>
          <span>&bull;</span>
          <Link to="/login?role=worker" className="hover:text-navy-900">
            Repair Staff
          </Link>
        </div>

        <p className="mt-4 text-center text-xs text-slate-500">
          Live in a managed building?{' '}
          <Link
            to="/get-started"
            className="font-semibold text-electric-500 hover:text-navy-900"
          >
            Create a Resident account
          </Link>
        </p>
      </div>
    </section>
  );
}
