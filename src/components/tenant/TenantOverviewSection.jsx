import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  PlusCircle,
} from 'lucide-react';
import { formatComplaintStatus, getStatusBadgeStyle } from '../../utils/labels';
import { Button } from '../common/Button';
import { AnimatedStat } from '../manager/AnimatedStat';

/**
 * Resident My Home summary view.
 */
export function TenantOverviewSection({
  dashboardData,
  onNavigateSection,
  onSelectComplaint,
}) {
  const summary = dashboardData?.summary || {};
  const properties = dashboardData?.properties || [];
  const recentComplaints = dashboardData?.recentComplaints || [];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            My Home
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your repair requests and check updates for your building.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={properties.length === 0}
          onClick={() => onNavigateSection('submit')}
        >
          <PlusCircle className="h-4 w-4" />
          Request a Repair
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatedStat
          label="My Buildings"
          value={summary.propertiesCount ?? 0}
          hint="Assigned residences"
          icon={Building2}
          accent="navy"
        />
        <AnimatedStat
          label="Total Requests"
          value={summary.totalComplaints ?? 0}
          hint="Submitted by you"
          icon={ClipboardList}
        />
        <AnimatedStat
          label="Being Fixed"
          value={(summary.pendingCount ?? 0) + (summary.activeCount ?? 0)}
          hint={`${summary.pendingCount ?? 0} waiting`}
          icon={Clock}
        />
        <AnimatedStat
          label="Fixed"
          value={summary.resolvedCount ?? 0}
          hint={`${summary.feedbackCount ?? 0} reviewed`}
          icon={CheckCircle2}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-stone-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-stone-100 pb-4">
            <h2 className="text-base font-bold text-navy-900">
              Recent Repair Requests
            </h2>
            <button
              type="button"
              onClick={() => onNavigateSection('complaints')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-electric-500 hover:underline"
            >
              See all
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentComplaints.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-stone-200 bg-stone-50 p-8 text-center">
              <ClipboardList className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-navy-900">
                No repair requests yet.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {properties.length === 0
                  ? 'Ask your manager to link your email to your building first.'
                  : 'Use Request a Repair whenever something needs fixing.'}
              </p>
            </div>
          ) : (
            <div className="mt-2 divide-y divide-stone-100">
              {recentComplaints.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectComplaint(c.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left transition-colors hover:bg-stone-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-electric-500">
                        {c.complaintNumber}
                      </span>
                      <p className="truncate text-sm font-semibold text-navy-900">
                        {c.title}
                      </p>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {c.property?.name} &bull; {c.category}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeStyle(
                      c.status
                    )}`}
                  >
                    {formatComplaintStatus(c.status)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6 lg:col-span-5">
          <div>
            <h2 className="text-base font-bold text-navy-900">Your Buildings</h2>
            {properties.length === 0 ? (
              <div className="mt-5 rounded-lg border border-dashed border-stone-200 bg-stone-50 p-6 text-center">
                <Building2 className="mx-auto h-7 w-7 text-slate-400" />
                <p className="mt-2.5 text-sm font-semibold text-navy-900">
                  No building linked yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Your manager can add you using your registered email.
                </p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-stone-100">
                {properties.map((p) => (
                  <div key={p.id} className="py-3">
                    <p className="text-sm font-semibold text-navy-900">
                      {p.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{p.address}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Manager: {p.manager?.name}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-stone-100 pt-4">
            <Button
              type="button"
              variant="outline-light"
              size="sm"
              onClick={() => onNavigateSection('profile')}
            >
              View Profile &amp; Buildings
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
