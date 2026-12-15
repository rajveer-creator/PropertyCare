import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
} from 'lucide-react';
import { BrandMark } from '../components/common/BrandMark';
import { Button } from '../components/common/Button';
import { getDashboardPath, useAuth } from '../hooks/useAuth';

/**
 * Public Resident registration page connected to POST /api/v1/auth/register.
 */
export function GetStartedPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(getDashboardPath(user.role), { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(
        'Use at least 8 characters with at least one letter and one number.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const createdUser = await register({
        name: trimmedName,
        email: trimmedEmail,
        password,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      });
      navigate(getDashboardPath(createdUser.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-stone-50 px-4 py-14 text-navy-900">
      <div className="w-full max-w-lg rounded-xl border border-stone-200 bg-white p-8 shadow-surface sm:p-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>

        <div className="mt-6">
          <BrandMark tone="light" />
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Create your Resident account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Request repairs, track progress, and share your review once a job is
            fixed.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="register-name"
              className="block text-xs font-semibold text-navy-900"
            >
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="register-email"
                className="block text-xs font-semibold text-navy-900"
              >
                Email address
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@example.com"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="register-phone"
                className="block text-xs font-semibold text-navy-900"
              >
                Phone (optional)
              </label>
              <input
                id="register-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 0100"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-xs font-semibold text-navy-900"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters with a letter and number"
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
                Creating account...
              </>
            ) : (
              <>
                Create Resident account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Building manager or repair staff?{' '}
          <Link
            to="/login"
            className="font-semibold text-electric-500 hover:text-navy-900"
          >
            Sign in here
          </Link>
        </p>
      </div>
    </section>
  );
}
