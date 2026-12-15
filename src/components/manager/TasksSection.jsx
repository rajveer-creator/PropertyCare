import { useState } from 'react';
import { ListChecks } from 'lucide-react';
import { formatTaskStatus, getStatusBadgeStyle } from '../../utils/labels';

const TASK_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'Being Fixed' },
  { value: 'COMPLETED', label: 'Fixed' },
];

/**
 * Manager Work Board showing all assigned jobs and their progress.
 */
export function TasksSection({ tasks, onOpenComplaints }) {
  const [filter, setFilter] = useState('ALL');

  const visible = tasks.filter((t) =>
    filter === 'ALL' ? true : t.status === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          See every job assigned to your repair staff and check progress.
        </p>
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-stone-200 bg-white p-1">
          {TASK_FILTERS.map((status) => (
            <button
              key={status.value}
              type="button"
              onClick={() => setFilter(status.value)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                filter === status.value
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:bg-stone-100'
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        {visible.length === 0 ? (
          <div className="p-12 text-center">
            <ListChecks className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-navy-900">
              No work assigned yet.
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              {tasks.length === 0
                ? 'Open Repair Requests and assign a staff member to start tracking jobs.'
                : 'No jobs match the selected filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-100 bg-stone-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-3">Repair Request</th>
                  <th className="px-5 py-3">Building</th>
                  <th className="px-5 py-3">Repair Staff</th>
                  <th className="px-5 py-3">Progress</th>
                  <th className="px-5 py-3">Due Date</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {visible.map((t) => (
                  <tr key={t.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs font-medium text-electric-500">
                        {t.complaint?.complaintNumber}
                      </span>
                      <p className="text-xs font-semibold text-navy-900">
                        {t.complaint?.title}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {t.complaint?.property?.name}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-navy-900">
                      {t.assignedTo?.name}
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
                      {t.dueDate
                        ? new Date(t.dueDate).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {onOpenComplaints && (
                        <button
                          type="button"
                          onClick={onOpenComplaints}
                          className="cursor-pointer text-xs font-semibold text-electric-500 hover:underline"
                        >
                          Open Request
                        </button>
                      )}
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
