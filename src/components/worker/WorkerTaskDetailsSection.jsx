import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Play,
} from 'lucide-react';
import { apiRequest } from '../../utils/api';
import {
  formatPriority,
  formatTaskStatus,
  getPriorityBadgeStyle,
  getStatusBadgeStyle,
} from '../../utils/labels';
import { Button } from '../common/Button';

/**
 * Repair Staff job detail view with Start Job, Work Notes, and Fixed confirmation.
 */
export function WorkerTaskDetailsSection({
  taskId,
  onBack,
  onTaskUpdated,
}) {
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [confirmComplete, setConfirmComplete] = useState(false);

  const loadTask = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/v1/worker/tasks/${taskId}`);
      setTask(data.task);
      setNotes(data.task.notes || '');
    } catch (err) {
      setError(err.message || 'Could not load job details.');
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleStatusUpdate = async (nextStatus) => {
    setActionError('');
    setActionSuccess('');
    setUpdating(true);

    try {
      const data = await apiRequest(`/api/v1/worker/tasks/${taskId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        }),
      });
      setTask(data.task);
      setConfirmComplete(false);
      setActionSuccess(
        nextStatus === 'IN_PROGRESS'
          ? 'Job started. Status is now Being Fixed.'
          : 'Job marked as Fixed.'
      );
      await onTaskUpdated();
    } catch (err) {
      setActionError(err.message || 'Could not update progress.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-electric-500 border-t-transparent" />
          Loading job details...
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        <p>{error || 'Job not found.'}</p>
        <Button
          type="button"
          variant="outline-light"
          size="sm"
          className="mt-4"
          onClick={onBack}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Today&apos;s Jobs
        </Button>
      </div>
    );
  }

  const c = task.complaint;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-navy-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Today&apos;s Jobs
      </button>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-electric-500">
                {c?.complaintNumber}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getPriorityBadgeStyle(
                  c?.priority
                )}`}
              >
                {formatPriority(c?.priority)}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeStyle(
                  task.status
                )}`}
              >
                {formatTaskStatus(task.status)}
              </span>
            </div>

            <h1 className="mt-3 text-xl font-bold text-navy-900">
              {c?.title}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {c?.property?.name} &bull; {c?.property?.address}
            </p>

            <div className="mt-6 border-t border-stone-100 pt-5">
              <p className="text-xs font-semibold text-slate-500">
                What needs fixing
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {c?.description}
              </p>
            </div>

            {c?.imageUrl && (
              <div className="mt-6 border-t border-stone-100 pt-5">
                <p className="text-xs font-semibold text-slate-500">
                  Resident Photo
                </p>
                <div className="mt-2 overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                  <img
                    src={c.imageUrl}
                    alt={c.title}
                    className="max-h-64 w-full object-contain"
                  />
                </div>
              </div>
            )}
          </div>

          {task.status !== 'COMPLETED' && c?.createdBy && (
            <div className="rounded-xl border border-stone-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">
                Resident Contact (For This Job)
              </p>
              <p className="mt-1.5 text-base font-bold text-navy-900">
                {c.createdBy.name}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {c.createdBy.email}
                </span>
                {c.createdBy.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {c.createdBy.phone}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 lg:col-span-5">
          <h2 className="border-b border-stone-100 pb-4 text-base font-bold text-navy-900">
            Update Progress
          </h2>

          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Assigned by</dt>
              <dd className="font-semibold text-navy-900">
                {task.assignedBy?.name}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Due date</dt>
              <dd className="inline-flex items-center gap-1 text-navy-900">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString()
                  : 'No deadline'}
              </dd>
            </div>
            {task.completedAt && (
              <div className="flex justify-between">
                <dt className="text-slate-500">Fixed on</dt>
                <dd className="text-emerald-700">
                  {new Date(task.completedAt).toLocaleString()}
                </dd>
              </div>
            )}
          </dl>

          {actionError && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{actionError}</span>
            </div>
          )}

          {actionSuccess && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{actionSuccess}</span>
            </div>
          )}

          <div className="mt-5">
            <label
              htmlFor="worker-notes"
              className="block text-xs font-semibold text-navy-900"
            >
              Work notes
            </label>
            <textarea
              id="worker-notes"
              rows={4}
              disabled={task.status === 'COMPLETED'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write what you checked or replaced..."
              className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none disabled:opacity-70"
            />
          </div>

          <div className="mt-5 space-y-3">
            {task.status === 'ASSIGNED' && (
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={updating}
                onClick={() => handleStatusUpdate('IN_PROGRESS')}
                className="w-full"
              >
                <Play className="h-4 w-4" />
                {updating ? 'Updating...' : 'Start Job'}
              </Button>
            )}

            {task.status === 'IN_PROGRESS' && !confirmComplete && (
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={updating}
                onClick={() => setConfirmComplete(true)}
                className="w-full"
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark as Fixed
              </Button>
            )}

            {task.status === 'IN_PROGRESS' && confirmComplete && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-semibold text-navy-900">
                  Confirm Repair is Fixed
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  This will mark the job Fixed and let the resident leave their
                  review.
                </p>
                <div className="mt-3 flex gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={updating}
                    onClick={() => handleStatusUpdate('COMPLETED')}
                  >
                    {updating ? 'Saving...' : 'Confirm Fixed'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline-light"
                    size="sm"
                    disabled={updating}
                    onClick={() => setConfirmComplete(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {task.status === 'COMPLETED' && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                This repair is marked as Fixed.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
