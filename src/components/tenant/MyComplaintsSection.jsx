import { useState } from 'react';
import { ArrowRight, ClipboardList, Search } from 'lucide-react';
import {
  formatComplaintStatus,
  formatPriority,
  getPriorityBadgeStyle,
  getStatusBadgeStyle,
} from '../../utils/labels';
import { Button } from '../common/Button';

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Waiting' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'Being Fixed' },
  { value: 'RESOLVED', label: 'Fixed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

/**
 * Filterable list of the Resident's repair requests.
 */
export function MyComplaintsSection({
  complaints,
  onSelectComplaint,
  onNewComplaint,
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const filtered = complaints.filter((c) => {
    const matchesStatus =
      statusFilter === 'ALL' ? true : c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.complaintNumber.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-stone-200 bg-white p-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setStatusFilter(s.value)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                statusFilter === s.value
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
            placeholder="Search requests..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pr-3 pl-8 text-xs text-navy-900 focus:border-electric-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-navy-900">
              No repair requests yet.
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              {complaints.length === 0
                ? 'You have not requested any repairs yet.'
                : 'No repair requests match your filter.'}
            </p>
            {complaints.length === 0 && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="mt-5"
                onClick={onNewComplaint}
              >
                Request a Repair
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-100 bg-stone-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-3">Ref #</th>
                  <th className="px-5 py-3">Issue &amp; Building</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => onSelectComplaint(c.id)}
                    className="cursor-pointer hover:bg-stone-50/70"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-medium text-electric-500">
                      {c.complaintNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {c.property?.name}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {c.category}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getPriorityBadgeStyle(
                          c.priority
                        )}`}
                      >
                        {formatPriority(c.priority)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeStyle(
                          c.status
                        )}`}
                      >
                        {formatComplaintStatus(c.status)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-electric-500">
                        View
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
