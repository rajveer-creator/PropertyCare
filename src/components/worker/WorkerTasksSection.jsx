import { useState } from 'react';
import { ArrowRight, Calendar, ClipboardList, Search } from 'lucide-react';
import {
  formatPriority,
  formatTaskStatus,
  getPriorityBadgeStyle,
  getStatusBadgeStyle,
} from '../../utils/labels';

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'Being Fixed' },
  { value: 'COMPLETED', label: 'Fixed' },
];

/**
 * Filterable Today's Jobs table for Repair Staff.
 */
export function WorkerTasksSection({ tasks, onSelectTask }) {
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const visible = tasks.filter((t) => {
    const matchStatus = filter === 'ALL' ? true : t.status === filter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      t.complaint?.title.toLowerCase().includes(q) ||
      t.complaint?.complaintNumber.toLowerCase().includes(q) ||
      t.complaint?.property?.name.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-stone-200 bg-white p-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setFilter(s.value)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                filter === s.value
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:bg-stone-100'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search job or building..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pr-3 pl-8 text-xs text-navy-900 focus:border-electric-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        {visible.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-navy-900">
              No jobs found.
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              {tasks.length === 0
                ? 'You have no jobs assigned right now.'
                : 'No jobs match your filter or search.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-100 bg-stone-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-3">Repair Request</th>
                  <th className="px-5 py-3">Building</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Progress</th>
                  <th className="px-5 py-3">Due Date</th>
                  <th className="px-5 py-3 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {visible.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => onSelectTask(t.id)}
                    className="cursor-pointer hover:bg-stone-50/70"
                  >
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs font-medium text-electric-500">
                        {t.complaint?.complaintNumber}
                      </span>
                      <p className="font-semibold text-navy-900">
                        {t.complaint?.title}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {t.complaint?.property?.name}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getPriorityBadgeStyle(
                          t.complaint?.priority
                        )}`}
                      >
                        {formatPriority(t.complaint?.priority)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeStyle(
                          t.status
                        )}`}
                      >
                        {formatTaskStatus(t.status)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {t.dueDate ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          {new Date(t.dueDate).toLocaleDateString()}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-electric-500">
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
