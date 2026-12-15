import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { formatComplaintStatus, formatPriority } from '../../utils/labels';

/**
 * Reports view powered by real PostgreSQL counts.
 */
export function AnalyticsSection({ dashboardData }) {
  const [dimension, setDimension] = useState('status');
  const summary = dashboardData?.summary || {};
  const analytics = dashboardData?.analytics || {};

  const statusSeries = Object.entries(analytics.byStatus || {}).map(
    ([key, count]) => ({ label: formatComplaintStatus(key), count })
  );
  const prioritySeries = Object.entries(analytics.byPriority || {}).map(
    ([key, count]) => ({ label: formatPriority(key), count })
  );
  const categorySeries = (analytics.byCategory || []).map((c) => ({
    label: c.category,
    count: c.count,
  }));

  const activeSeries =
    dimension === 'status'
      ? statusSeries
      : dimension === 'priority'
      ? prioritySeries
      : categorySeries;

  const maxCount = Math.max(1, ...activeSeries.map((s) => s.count));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Total Repair Requests
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-navy-900">
            {summary.complaintsCount ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Fixed Rate</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-navy-900">
            {summary.complaintsCount > 0
              ? `${Math.round(
                  (summary.resolvedComplaintsCount / summary.complaintsCount) *
                    100
                )}%`
              : '0%'}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Assigned Jobs</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-navy-900">
            {summary.tasksCount ?? 0}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-5">
          <div className="flex items-center gap-3">
            <BarChart3 className="h-5 w-5 text-electric-500" />
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Building Reports
              </h2>
              <p className="text-xs text-slate-500">
                Breakdown across your buildings
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 p-1">
            {[
              { id: 'status', label: 'By Status' },
              { id: 'priority', label: 'By Priority' },
              { id: 'category', label: 'By Category' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDimension(tab.id)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  dimension === tab.id
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeSeries.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-navy-900">
              No repair requests yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Category counts will appear here once residents submit requests.
            </p>
          </div>
        ) : (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {activeSeries.map((item) => {
              const heightPct = Math.round((item.count / maxCount) * 100);
              return (
                <div
                  key={item.label}
                  className="flex flex-col justify-between rounded-lg border border-stone-100 bg-stone-50 p-4"
                >
                  <div className="flex h-28 items-end">
                    <div className="w-full rounded-md bg-stone-200/70 p-1">
                      <div
                        className="w-full rounded-sm bg-electric-500 transition-all duration-300"
                        style={{
                          height: `${item.count === 0 ? 4 : Math.max(heightPct, 12)}px`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex items-baseline justify-between border-t border-stone-200 pt-2.5">
                    <span className="truncate text-xs font-medium text-slate-600">
                      {item.label}
                    </span>
                    <span className="font-display text-lg font-bold tabular-nums text-navy-900">
                      {item.count}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
