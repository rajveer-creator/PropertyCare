import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  HardHat,
  LogOut,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../utils/api';

const ROLE_META = {
  PROPERTY_MANAGER: {
    label: 'Property Manager Console',
    subtitle: 'Manage maintenance teams, properties, and service standards.',
  },
  TENANT: {
    label: 'Tenant Portal',
    subtitle: 'Your authenticated resident workspace is active.',
  },
  WORKER: {
    label: 'Maintenance Technician Workspace',
    subtitle: 'Your authenticated field operations workspace is active.',
  },
};

/**
 * Authenticated role-based dashboard shell.
 */
export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [workerName, setWorkerName] = useState('');
  const [workerEmail, setWorkerEmail] = useState('');
  const [workerPhone, setWorkerPhone] = useState('');
  const [workerPassword, setWorkerPassword] = useState('');
  const [workerError, setWorkerError] = useState('');
  const [workerSuccess, setWorkerSuccess] = useState('');
  const [creatingWorker, setCreatingWorker] = useState(false);

  const meta = ROLE_META[user?.role] || ROLE_META.TENANT;

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleCreateWorker = async (e) => {
    e.preventDefault();
    setWorkerError('');
    setWorkerSuccess('');

    if (workerName.trim().length < 2) {
      setWorkerError('Worker name must be at least 2 characters.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workerEmail.trim())) {
      setWorkerError('Please enter a valid worker email address.');
      return;
    }

    if (
      workerPassword.length < 8 ||
      !/[A-Za-z]/.test(workerPassword) ||
      !/[0-9]/.test(workerPassword)
    ) {
      setWorkerError(
        'Worker password must be at least 8 characters with a letter and a number.'
      );
      return;
    }

    setCreatingWorker(true);
    try {
      const data = await apiRequest('/api/v1/users/workers', {
        method: 'POST',
        body: JSON.stringify({
          name: workerName.trim(),
          email: workerEmail.trim().toLowerCase(),
          password: workerPassword,
          ...(workerPhone.trim() ? { phone: workerPhone.trim() } : {}),
        }),
      });
      setWorkerSuccess(
        `Worker account created for ${data.user.name} (${data.user.email}).`
      );
      setWorkerName('');
      setWorkerEmail('');
      setWorkerPhone('');
      setWorkerPassword('');
    } catch (err) {
      setWorkerError(err.message || 'Failed to create worker account.');
    } finally {
      setCreatingWorker(false);
    }
  };

  return (
    <section className="min-h-[calc(100vh-140px)] bg-navy-900 py-14 text-white">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Session Header */}
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-white/10 bg-navy-800/70 p-7 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-lavender-300/20 bg-lavender-300/10 px-3 py-1 font-mono text-[11px] font-medium text-lavender-200">
              <ShieldCheck className="h-3.5 w-3.5 text-electric-400" />
              {user?.role}
            </span>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {meta.label}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">{meta.subtitle}</p>
          </div>

          <Button
            type="button"
            variant="outline-dark"
            size="md"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>

        {/* Account Summary */}
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-navy-800/40 p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Authenticated User
            </p>
            <p className="mt-2 text-base font-semibold text-white">
              {user?.name}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-navy-800/40 p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Email
            </p>
            <p className="mt-2 truncate font-mono text-sm text-slate-200">
              {user?.email}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-navy-800/40 p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Session Security
            </p>
            <p className="mt-2 text-sm font-medium text-electric-400">
              HTTP-Only Cookie Verified
            </p>
          </div>
        </div>

        {/* Manager-only Worker Creation */}
        {user?.role === 'PROPERTY_MANAGER' && (
          <div className="mt-8 rounded-2xl border border-stone-200 bg-stone-50 p-7 text-navy-900 sm:p-9">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
                <HardHat className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-navy-900">
                  Add Maintenance Worker
                </h2>
                <p className="text-xs text-slate-600">
                  Provision a technician account with automatic{' '}
                  <span className="font-mono font-medium">WORKER</span> role
                  assignment.
                </p>
              </div>
            </div>

            {workerError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>{workerError}</span>
              </div>
            )}

            {workerSuccess && (
              <div
                role="status"
                className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{workerSuccess}</span>
              </div>
            )}

            <form
              onSubmit={handleCreateWorker}
              noValidate
              className="mt-6 grid gap-4 sm:grid-cols-2"
            >
              <div>
                <label
                  htmlFor="worker-name"
                  className="block font-mono text-[11px] uppercase tracking-wider text-slate-500"
                >
                  Worker Name
                </label>
                <input
                  id="worker-name"
                  type="text"
                  required
                  value={workerName}
                  onChange={(e) => setWorkerName(e.target.value)}
                  placeholder="Marcus Vance"
                  className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="worker-email"
                  className="block font-mono text-[11px] uppercase tracking-wider text-slate-500"
                >
                  Worker Email
                </label>
                <input
                  id="worker-email"
                  type="email"
                  required
                  value={workerEmail}
                  onChange={(e) => setWorkerEmail(e.target.value)}
                  placeholder="m.vance@propertycare.local"
                  className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="worker-phone"
                  className="block font-mono text-[11px] uppercase tracking-wider text-slate-500"
                >
                  Phone (Optional)
                </label>
                <input
                  id="worker-phone"
                  type="tel"
                  value={workerPhone}
                  onChange={(e) => setWorkerPhone(e.target.value)}
                  placeholder="+1 555-0142"
                  className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="worker-password"
                  className="block font-mono text-[11px] uppercase tracking-wider text-slate-500"
                >
                  Temporary Password
                </label>
                <input
                  id="worker-password"
                  type="password"
                  required
                  value={workerPassword}
                  onChange={(e) => setWorkerPassword(e.target.value)}
                  placeholder="Min. 8 chars with letter & number"
                  className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={creatingWorker}
                  className="disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" />
                  {creatingWorker ? 'Creating Worker...' : 'Create Worker Account'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
