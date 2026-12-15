import { ArrowRight, CheckCircle2 } from 'lucide-react';

/**
 * Completed Work history for Repair Staff.
 */
export function WorkerCompletedSection({ tasks, onSelectTask }) {
  const completed = tasks.filter((t) => t.status === 'COMPLETED');

  if (completed.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
        <CheckCircle2 className="mx-auto h-9 w-9 text-slate-400" />
        <h2 className="mt-3 text-base font-bold text-navy-900">
          No completed work yet.
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Jobs you mark as Fixed will show up here for reference.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
      <div className="border-b border-stone-100 px-5 py-3.5">
        <span className="text-xs font-semibold text-slate-500">
          Completed Work ({completed.length})
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-100 bg-stone-50 text-xs font-semibold text-slate-500">
            <tr>
              <th className="px-5 py-3">Repair Request</th>
              <th className="px-5 py-3">Building</th>
              <th className="px-5 py-3">Fixed On</th>
              <th className="px-5 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {completed.map((t) => (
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
                <td className="px-5 py-3.5 text-xs text-slate-500">
                  {t.completedAt
                    ? new Date(t.completedAt).toLocaleString()
                    : '—'}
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
    </div>
  );
}
