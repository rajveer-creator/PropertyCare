import { Building2, LogOut, Mail, MapPin, Phone, PlusCircle } from 'lucide-react';
import { formatRole } from '../../utils/labels';
import { Button } from '../common/Button';

/**
 * Resident My Profile view including account details and assigned buildings.
 */
export function TenantProfileSection({
  user,
  properties,
  onReportIssue,
  onLogout,
}) {
  return (
    <div className="space-y-8">
      <div className="max-w-2xl rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4">
          <h2 className="text-base font-bold text-navy-900">My Profile</h2>
          <Button type="button" variant="outline-light" size="sm" onClick={onLogout}>
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>

        <dl className="mt-4 divide-y divide-stone-100 text-sm">
          <div className="flex items-center justify-between py-3">
            <dt className="text-slate-500">Full name</dt>
            <dd className="font-semibold text-navy-900">{user?.name}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-slate-500">Email</dt>
            <dd className="text-xs text-navy-900">{user?.email}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-slate-500">Phone</dt>
            <dd className="text-xs text-navy-900">
              {user?.phone || 'Not provided'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-slate-500">Account type</dt>
            <dd className="rounded-md bg-navy-900 px-2.5 py-1 text-xs font-medium text-white">
              {formatRole(user?.role)}
            </dd>
          </div>
        </dl>
      </div>

      <div>
        <h2 className="text-base font-bold text-navy-900">My Buildings</h2>
        <p className="mt-1 text-xs text-slate-500">
          Buildings your manager has linked to your account.
        </p>

        {properties.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center">
            <Building2 className="mx-auto h-9 w-9 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-navy-900">
              No buildings linked yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ask your manager to add your email to your building.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {properties.map((prop) => (
              <div
                key={prop.id}
                className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6"
              >
                <div>
                  <h3 className="text-base font-bold text-navy-900">
                    {prop.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    {prop.address}
                  </p>
                  {prop.description && (
                    <p className="mt-3 text-xs leading-relaxed text-slate-600">
                      {prop.description}
                    </p>
                  )}

                  <div className="mt-4 rounded-lg border border-stone-100 bg-stone-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Manager</p>
                    <p className="mt-0.5 text-sm font-semibold text-navy-900">
                      {prop.manager?.name}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3 w-3 text-slate-400" />
                        {prop.manager?.email}
                      </span>
                      {prop.manager?.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-400" />
                          {prop.manager.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-stone-100 pt-4">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => onReportIssue(prop.id)}
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    Request a Repair
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
