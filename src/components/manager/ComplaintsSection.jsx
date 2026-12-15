import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  HardHat,
  Mail,
  MapPin,
  Phone,
  UserCheck,
} from 'lucide-react';
import { apiRequest } from '../../utils/api';
import {
  formatComplaintStatus,
  formatPriority,
  formatTaskStatus,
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
const PRIORITY_FILTERS = ['ALL', 'LOW', 'MEDIUM', 'HIGH', 'URGENT'];

/**
 * Manager Repair Requests view with filters, detail view, and Assign Work workflow.
 */
export function ComplaintsSection({
  complaints,
  properties,
  workers,
  onDataChanged,
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [propertyFilter, setPropertyFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);

  const [workerId, setWorkerId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignSuccess, setAssignSuccess] = useState('');
  const [assigning, setAssigning] = useState(false);

  const visible = complaints.filter((c) => {
    const matchStatus =
      statusFilter === 'ALL' ? true : c.status === statusFilter;
    const matchPriority =
      priorityFilter === 'ALL' ? true : c.priority === priorityFilter;
    const matchProperty =
      propertyFilter === 'ALL' ? true : c.propertyId === propertyFilter;
    return matchStatus && matchPriority && matchProperty;
  });

  const selectedComplaint =
    complaints.find((c) => c.id === selectedId) || null;

  const openComplaint = (complaint) => {
    setSelectedId(complaint.id);
    setWorkerId(complaint.task?.assignedToId || workers[0]?.id || '');
    setDueDate(
      complaint.task?.dueDate
        ? new Date(complaint.task.dueDate).toISOString().slice(0, 10)
        : ''
    );
    setNotes(complaint.task?.notes || '');
    setAssignError('');
    setAssignSuccess('');
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setAssignError('');
    setAssignSuccess('');

    const targetWorkerId = workerId || workers[0]?.id;
    if (!targetWorkerId) {
      setAssignError('Please add a Repair Staff member first.');
      return;
    }

    const isReassign = Boolean(selectedComplaint.task);

    setAssigning(true);
    try {
      await apiRequest(
        `/api/v1/manager/complaints/${selectedComplaint.id}/assign`,
        {
          method: 'POST',
          body: JSON.stringify({
            workerId: targetWorkerId,
            ...(dueDate ? { dueDate: new Date(dueDate).toISOString() } : {}),
            ...(notes.trim() ? { notes: notes.trim() } : {}),
            reassign: isReassign,
          }),
        }
      );

      setAssignSuccess(
        isReassign
          ? 'Work reassigned to selected staff member.'
          : 'Work assigned to repair staff.'
      );
      await onDataChanged();
    } catch (err) {
      setAssignError(err.message || 'Could not assign work.');
    } finally {
      setAssigning(false);
    }
  };

  if (selectedComplaint) {
    const canAssignOrReassign =
      selectedComplaint.status !== 'RESOLVED' &&
      selectedComplaint.status !== 'CANCELLED' &&
      selectedComplaint.task?.status !== 'COMPLETED';

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Repair Requests
        </button>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-electric-500">
                  {selectedComplaint.complaintNumber}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getPriorityBadgeStyle(
                    selectedComplaint.priority
                  )}`}
                >
                  {formatPriority(selectedComplaint.priority)}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeStyle(
                    selectedComplaint.status
                  )}`}
                >
                  {formatComplaintStatus(selectedComplaint.status)}
                </span>
              </div>

              <h2 className="mt-3 text-xl font-bold text-navy-900">
                {selectedComplaint.title}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {selectedComplaint.property?.name} &bull;{' '}
                {selectedComplaint.category} &bull;{' '}
                {new Date(selectedComplaint.createdAt).toLocaleString()}
              </p>

              <div className="mt-6 border-t border-stone-100 pt-5">
                <p className="text-xs font-semibold text-slate-500">
                  Issue Description
                </p>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {selectedComplaint.description}
                </p>
              </div>

              {selectedComplaint.imageUrl && (
                <div className="mt-6 border-t border-stone-100 pt-5">
                  <p className="text-xs font-semibold text-slate-500">
                    Attached Photo
                  </p>
                  <div className="mt-2 overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                    <img
                      src={selectedComplaint.imageUrl}
                      alt={selectedComplaint.title}
                      className="max-h-64 w-full object-contain"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">
                Requested By Resident
              </p>
              <p className="mt-1.5 text-base font-bold text-navy-900">
                {selectedComplaint.createdBy?.name}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {selectedComplaint.createdBy?.email}
                </span>
                {selectedComplaint.createdBy?.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {selectedComplaint.createdBy.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6 lg:col-span-5">
            <div className="flex items-center gap-2.5 border-b border-stone-100 pb-4">
              <HardHat className="h-4 w-4 text-electric-500" />
              <h3 className="text-base font-bold text-navy-900">
                {selectedComplaint.task
                  ? 'Reassign Repair Staff'
                  : 'Assign Repair Staff'}
              </h3>
            </div>

            {selectedComplaint.task && (
              <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Current Progress</span>
                  <span className="font-semibold text-electric-500">
                    {formatTaskStatus(selectedComplaint.task.status)}
                  </span>
                </div>
                <p className="mt-1.5 font-semibold text-navy-900">
                  Assigned to: {selectedComplaint.task.assignedTo?.name}
                </p>
                {selectedComplaint.task.dueDate && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Due:{' '}
                    {new Date(
                      selectedComplaint.task.dueDate
                    ).toLocaleDateString()}
                  </p>
                )}
              </div>
            )}

            {assignError && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{assignError}</span>
              </div>
            )}

            {assignSuccess && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{assignSuccess}</span>
              </div>
            )}

            {canAssignOrReassign ? (
              <form onSubmit={handleAssignSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="assign-worker"
                    className="block text-xs font-semibold text-navy-900"
                  >
                    Repair Staff
                  </label>
                  <select
                    id="assign-worker"
                    value={workerId || workers[0]?.id || ''}
                    onChange={(e) => setWorkerId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
                  >
                    {workers.length === 0 ? (
                      <option value="">No repair staff available</option>
                    ) : (
                      workers.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w._count?.tasksAssignedTo ?? 0} jobs)
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="assign-due"
                    className="block text-xs font-semibold text-navy-900"
                  >
                    Due date (optional)
                  </label>
                  <input
                    id="assign-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="assign-notes"
                    className="block text-xs font-semibold text-navy-900"
                  >
                    Notes for staff (optional)
                  </label>
                  <textarea
                    id="assign-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Key location, best time to visit, or tools needed..."
                    className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={assigning || workers.length === 0}
                  className="w-full"
                >
                  <UserCheck className="h-4 w-4" />
                  {assigning
                    ? 'Saving...'
                    : selectedComplaint.task
                    ? 'Reassign Work'
                    : 'Assign Work'}
                </Button>
              </form>
            ) : (
              <p className="mt-5 rounded-lg border border-dashed border-stone-200 bg-stone-50 px-4 py-3 text-xs text-slate-500">
                This request is already {formatComplaintStatus(selectedComplaint.status)} and
                cannot be reassigned.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-stone-200 bg-white p-1">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status.value}
              type="button"
              onClick={() => setStatusFilter(status.value)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                statusFilter === status.value
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:bg-stone-100'
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-navy-900 focus:border-electric-500 focus:outline-none"
          >
            {PRIORITY_FILTERS.map((p) => (
              <option key={p} value={p}>
                Priority: {p === 'ALL' ? 'All' : formatPriority(p)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by building"
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-navy-900 focus:border-electric-500 focus:outline-none"
          >
            <option value="ALL">All Buildings</option>
            {properties.map((prop) => (
              <option key={prop.id} value={prop.id}>
                {prop.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        {visible.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-navy-900">
              No repair requests yet.
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              {complaints.length === 0
                ? 'Requests from residents in your buildings will appear here.'
                : 'No repair requests match your selected filters.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-100 bg-stone-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-3">Ref #</th>
                  <th className="px-5 py-3">Issue &amp; Resident</th>
                  <th className="px-5 py-3">Building</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Repair Staff</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {visible.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => openComplaint(c)}
                    className="cursor-pointer hover:bg-stone-50/70"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-medium text-electric-500">
                      {c.complaintNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {c.createdBy?.name}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {c.property?.name}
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
                    <td className="px-5 py-3.5 text-xs text-navy-900">
                      {c.task?.assignedTo?.name || (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="text-xs font-semibold text-electric-500">
                        {c.task ? 'Manage' : 'Assign Work'}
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
