import { Building2, Mail, MapPin, Phone, PlusCircle } from 'lucide-react';
import { Button } from '../common/Button';

/**
 * Displays properties where the authenticated tenant is a registered member.
 */
export function TenantPropertiesSection({ properties, onReportIssue }) {
  if (properties.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
        <Building2 className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-4 text-base font-bold text-navy-900">
          No assigned properties yet
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          Once your property manager assigns your registered email to a
          building, it will appear here and you can submit maintenance requests.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {properties.map((prop) => (
        <div
          key={prop.id}
          className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6"
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-electric-500">
                  Assigned Property
                </span>
                <h2 className="mt-1 text-lg font-bold text-navy-900">
                  {prop.name}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {prop.address}
                </p>
              </div>
              <span className="shrink-0 rounded-md bg-stone-100 px-2.5 py-1 font-mono text-[11px] text-navy-900">
                {prop._count?.complaints ?? 0} requests
              </span>
            </div>

            {prop.description && (
              <p className="mt-4 text-xs leading-relaxed text-slate-600">
                {prop.description}
              </p>
            )}

            <div className="mt-5 rounded-xl border border-stone-100 bg-stone-50 p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Property Manager
              </p>
              <p className="mt-1 text-sm font-semibold text-navy-900">
                {prop.manager?.name}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {prop.manager?.email}
                </span>
                {prop.manager?.phone && (
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {prop.manager.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-stone-100 pt-4">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => onReportIssue(prop.id)}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Report Issue Here
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
