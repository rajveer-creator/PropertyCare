import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardList,
  HardHat,
  Plus,
  Users,
} from 'lucide-react';
import { Button } from '../common/Button';
import { AnimatedStat } from './AnimatedStat';

/**
 * Manager Home combining portfolio summary, request breakdown, and building snapshot.
 */
export function OverviewSection({
  dashboardData,
  properties,
  onNavigateSection,
}) {
  const [chartMode, setChartMode] = useState('status');
  const summary = dashboardData?.summary || {};
  const analytics = dashboardData?.analytics || {};

  const statusData = [
    { label: 'Waiting', value: analytics.byStatus?.PENDING || 0, color: 'bg-amber-500' },
    { label: 'Assigned', value: analytics.byStatus?.ASSIGNED || 0, color: 'bg-indigo-500' },
    { label: 'Being Fixed', value: analytics.byStatus?.IN_PROGRESS || 0, color: 'bg-electric-500' },
    { label: 'Fixed', value: analytics.byStatus?.RESOLVED || 0, color: 'bg-emerald-500' },
  ];

  const priorityData = [
    { label: 'Urgent', value: analytics.byPriority?.URGENT || 0, color: 'bg-rose-500' },
    { label: 'High', value: analytics.byPriority?.HIGH || 0, color: 'bg-amber-500' },
    { label: 'Medium', value: analytics.byPriority?.MEDIUM || 0, color: 'bg-electric-500' },
    { label: 'Low', value: analytics.byPriority?.LOW || 0, color: 'bg-slate-400' },
  ];

  const chartItems = chartMode === 'status' ? statusData : priorityData;
  const maxVal = Math.max(1, ...chartItems.map((d) => d.value));

  return (
    <div className="space-y-7">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AnimatedStat
          label="Buildings"
          value={summary.propertiesCount ?? properties.length}
          hint="Managed properties"
          icon={Building2}
          accent="navy"
        />
        <AnimatedStat
          label="Residents"
          value={summary.tenantsCount ?? 0}
          hint="Assigned to buildings"
          icon={Users}
        />
        <AnimatedStat
          label="Repair Staff"
          value={summary.workersCount ?? 0}
          hint="Active technicians"
          icon={HardHat}
        />
        <AnimatedStat
          label="Open Requests"
          value={summary.openComplaintsCount ?? 0}
          hint={`${summary.resolvedComplaintsCount ?? 0} fixed so far`}
          icon={ClipboardList}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Request Breakdown */}
        <div className="rounded-xl border border-stone-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Repair Requests Overview
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Current counts across all your buildings
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 p-1">
              {[
                { id: 'status', label: 'By Status' },
                { id: 'priority', label: 'By Priority' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartMode(tab.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    chartMode === tab.id
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {chartItems.map((item) => {
              const widthPct = Math.round((item.value / maxVal) * 100);
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-navy-900">
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {item.value}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.color}`}
                      style={{
                        width: `${item.value === 0 ? 0 : Math.max(widthPct, 4)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {summary.complaintsCount === 0 && (
            <p className="mt-6 rounded-lg border border-dashed border-stone-200 bg-stone-50 px-4 py-3 text-xs text-slate-500">
              No repair requests yet. Numbers will update here as residents
              submit requests.
            </p>
          )}
        </div>

        {/* Buildings Snapshot */}
        <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6 lg:col-span-5">
          <div>
            <h2 className="text-base font-bold text-navy-900">
              Your Buildings
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Quick look at your properties
            </p>

            {properties.length === 0 ? (
              <div className="mt-6 rounded-lg border border-dashed border-stone-200 bg-stone-50 p-6 text-center">
                <Building2 className="mx-auto h-7 w-7 text-slate-400" />
                <p className="mt-2.5 text-sm font-semibold text-navy-900">
                  No buildings added yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add your first building to invite residents and track repairs.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="mt-4"
                  onClick={() => onNavigateSection('properties')}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Building
                </Button>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-stone-100">
                {properties.slice(0, 4).map((prop) => (
                  <div
                    key={prop.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy-900">
                        {prop.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {prop.address}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-stone-100 px-2 py-1 text-xs font-medium text-navy-900">
                      {prop._count?.members ?? prop.members?.length ?? 0}{' '}
                      residents
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-stone-100 pt-4">
            <Button
              type="button"
              variant="dark"
              size="sm"
              onClick={() => onNavigateSection('properties')}
            >
              View Buildings
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline-light"
              size="sm"
              onClick={() => onNavigateSection('workers')}
            >
              Repair Staff
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
