import { LogOut, ShieldCheck } from 'lucide-react';
import { formatRole } from '../../utils/labels';
import { Button } from '../common/Button';

/**
 * Repair Staff profile & session view.
 */
export function WorkerProfileSection({ user, summary, onLogout }) {
  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
        <h2 className="text-base font-bold text-navy-900">My Profile</h2>

        <dl className="mt-5 divide-y divide-stone-100 text-sm">
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-slate-500">Full name</dt>
            <dd className="font-semibold text-navy-900">{user?.name}</dd>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-slate-500">Email</dt>
            <dd className="text-xs text-navy-900">{user?.email}</dd>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-slate-500">Phone</dt>
            <dd className="text-xs text-navy-900">
              {user?.phone || 'Not provided'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-slate-500">Role</dt>
            <dd className="rounded-md bg-navy-900 px-2.5 py-1 text-xs font-medium text-white">
              {formatRole(user?.role)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-slate-500">Completed jobs</dt>
            <dd className="font-display text-base font-bold text-navy-900">
              {summary?.completedCount ?? 0}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-electric-500" />
          <div>
            <p className="text-sm font-semibold text-navy-900">
              Signed in securely
            </p>
            <p className="text-xs text-slate-500">
              Your session is protected with an HTTP-only cookie.
            </p>
          </div>
        </div>
        <Button type="button" variant="outline-light" size="sm" onClick={onLogout}>
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </Button>
      </div>
    </div>
  );
}
