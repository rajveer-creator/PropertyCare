import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  HardHat,
  MapPin,
  Star,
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

const TIMELINE_STAGES = [
  { key: 'PENDING', label: 'Waiting' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'Being Fixed' },
  { key: 'RESOLVED', label: 'Fixed' },
];

/**
 * Detailed repair request view with progress timeline, staff info, and Your Review form.
 */
export function ComplaintDetailsSection({
  complaintId,
  onBack,
  onFeedbackSubmitted,
}) {
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [fbError, setFbError] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!complaintId) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/v1/complaints/${complaintId}`);
      setComplaint(data.complaint);
    } catch (err) {
      setError(err.message || 'Could not load repair request details.');
    } finally {
      setLoading(false);
    }
  }, [complaintId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setFbError('');

    if (rating < 1 || rating > 5) {
      setFbError('Please choose a rating between 1 and 5.');
      return;
    }

    setFbSubmitting(true);
    try {
      await apiRequest(`/api/v1/complaints/${complaintId}/feedback`, {
        method: 'POST',
        body: JSON.stringify({
          rating,
          ...(comment.trim() ? { comment: comment.trim() } : {}),
        }),
      });
      await loadDetail();
      await onFeedbackSubmitted();
    } catch (err) {
      setFbError(err.message || 'Could not save your review.');
    } finally {
      setFbSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-electric-500 border-t-transparent" />
          Loading request details...
        </div>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        <p>{error || 'Repair request not found.'}</p>
        <Button
          type="button"
          variant="outline-light"
          size="sm"
          className="mt-4"
          onClick={onBack}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Requests
        </Button>
      </div>
    );
  }

  const currentStageIndex = TIMELINE_STAGES.findIndex(
    (s) => s.key === complaint.status
  );

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-navy-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to My Requests
      </button>

      <div className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 pb-5">
          <span className="font-mono text-xs font-semibold text-electric-500">
            {complaint.complaintNumber}
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getPriorityBadgeStyle(
              complaint.priority
            )}`}
          >
            {formatPriority(complaint.priority)}
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeStyle(
              complaint.status
            )}`}
          >
            {formatComplaintStatus(complaint.status)}
          </span>

          <h1 className="mt-2 w-full text-xl font-bold text-navy-900 sm:text-2xl">
            {complaint.title}
          </h1>
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {complaint.property?.name} &bull; {complaint.category} &bull;{' '}
            {new Date(complaint.createdAt).toLocaleString()}
          </p>
        </div>

        {complaint.status !== 'CANCELLED' && (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TIMELINE_STAGES.map((stage, idx) => {
              const reached = currentStageIndex >= idx;
              return (
                <div
                  key={stage.key}
                  className={`rounded-lg border px-3.5 py-2.5 ${
                    reached
                      ? 'border-electric-500/30 bg-blue-50/60 text-navy-900'
                      : 'border-stone-200 bg-stone-50 text-slate-400'
                  }`}
                >
                  <p className="font-mono text-[10px]">0{idx + 1}</p>
                  <p className="mt-0.5 text-xs font-semibold">{stage.label}</p>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6">
          <h2 className="text-xs font-semibold text-slate-500">Details</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {complaint.description}
          </p>
        </div>

        {complaint.imageUrl && (
          <div className="mt-6">
            <h2 className="text-xs font-semibold text-slate-500">
              Attached Photo
            </h2>
            <div className="mt-2 overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
              <img
                src={complaint.imageUrl}
                alt={complaint.title}
                className="max-h-72 w-full object-contain"
              />
            </div>
          </div>
        )}
      </div>

      {/* Repair Staff Progress */}
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex items-center gap-2.5">
          <HardHat className="h-4 w-4 text-electric-500" />
          <h2 className="text-base font-bold text-navy-900">
            Repair Staff Progress
          </h2>
        </div>

        {!complaint.task ? (
          <p className="mt-3 rounded-lg border border-dashed border-stone-200 bg-stone-50 px-4 py-3 text-xs text-slate-500">
            Waiting for your manager to assign repair staff.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 rounded-lg border border-stone-100 bg-stone-50 p-4 sm:grid-cols-3">
            <div>
              <p className="text-[11px] text-slate-500">Assigned Staff</p>
              <p className="mt-1 text-sm font-semibold text-navy-900">
                {complaint.task.assignedTo?.name}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Progress</p>
              <p className="mt-1 text-xs font-semibold text-electric-500">
                {formatTaskStatus(complaint.task.status)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Target Date</p>
              <p className="mt-1 text-xs text-navy-900">
                {complaint.task.dueDate
                  ? new Date(complaint.task.dueDate).toLocaleDateString()
                  : 'Not set'}
              </p>
            </div>
            {complaint.task.notes && (
              <div className="sm:col-span-3">
                <p className="text-[11px] text-slate-500">Work Notes</p>
                <p className="mt-1 text-xs text-slate-700">
                  {complaint.task.notes}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Your Review (when Fixed) */}
      {complaint.status === 'RESOLVED' && (
        <div className="rounded-xl border border-stone-200 bg-white p-6">
          <h2 className="text-base font-bold text-navy-900">Your Review</h2>

          {complaint.feedback ? (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Review Saved
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-4 w-4 ${
                        n <= complaint.feedback.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-stone-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
              {complaint.feedback.comment && (
                <p className="mt-2.5 text-xs text-slate-700">
                  {complaint.feedback.comment}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-4">
              {fbError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                  <span>{fbError}</span>
                </div>
              )}

              <div>
                <span className="block text-xs font-semibold text-navy-900">
                  How was the repair? (1–5)
                </span>
                <div className="mt-2 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5`}
                      className="cursor-pointer rounded-lg p-1.5 hover:bg-stone-100"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="feedback-comment"
                  className="block text-xs font-semibold text-navy-900"
                >
                  Comment (optional)
                </label>
                <textarea
                  id="feedback-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how the repair went..."
                  className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={fbSubmitting}
              >
                {fbSubmitting ? 'Saving...' : 'Submit Review'}
              </Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
