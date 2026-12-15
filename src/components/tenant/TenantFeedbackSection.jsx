import { ArrowRight, Bell, MessageSquarePlus, Star } from 'lucide-react';
import { formatComplaintStatus, getStatusBadgeStyle } from '../../utils/labels';
import { Button } from '../common/Button';

/**
 * Resident Updates & Your Review hub.
 */
export function TenantFeedbackSection({ complaints, onSelectComplaint }) {
  const activeUpdates = complaints.filter(
    (c) => c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS'
  );
  const awaitingReview = complaints.filter(
    (c) => c.status === 'RESOLVED' && !c.feedback
  );
  const submittedReviews = complaints.filter((c) => Boolean(c.feedback));

  return (
    <div className="space-y-7">
      {/* Live Progress Updates */}
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-electric-500" />
          <h2 className="text-base font-bold text-navy-900">
            Active Repair Updates ({activeUpdates.length})
          </h2>
        </div>

        {activeUpdates.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-stone-200 bg-stone-50 px-4 py-3 text-xs text-slate-500">
            No repairs are currently assigned or being fixed.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-stone-100">
            {activeUpdates.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectComplaint(c.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left hover:bg-stone-50/70"
              >
                <div>
                  <span className="font-mono text-xs font-medium text-electric-500">
                    {c.complaintNumber}
                  </span>
                  <p className="text-sm font-semibold text-navy-900">
                    {c.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    Repair Staff: {c.task?.assignedTo?.name || 'Assigned'}
                  </p>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeStyle(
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

      {/* Waiting for Your Review */}
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="text-base font-bold text-navy-900">
          Fixed &amp; Ready for Your Review ({awaitingReview.length})
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Let us know how the repair went once a job is marked Fixed.
        </p>

        {awaitingReview.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-stone-200 bg-stone-50 px-4 py-3 text-xs text-slate-500">
            No fixed requests are waiting for your review.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-stone-100">
            {awaitingReview.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div>
                  <span className="font-mono text-xs font-medium text-electric-500">
                    {c.complaintNumber}
                  </span>
                  <p className="text-sm font-semibold text-navy-900">
                    {c.title}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => onSelectComplaint(c.id)}
                >
                  Leave Your Review
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past Reviews */}
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="text-base font-bold text-navy-900">
          Your Past Reviews ({submittedReviews.length})
        </h2>

        {submittedReviews.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-stone-200 bg-stone-50 p-8 text-center">
            <MessageSquarePlus className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2.5 text-sm font-semibold text-navy-900">
              No reviews yet.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {submittedReviews.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-stone-100 bg-stone-50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-medium text-electric-500">
                      {c.complaintNumber}
                    </span>
                    <p className="text-sm font-semibold text-navy-900">
                      {c.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-4 w-4 ${
                          n <= c.feedback.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                {c.feedback.comment && (
                  <p className="mt-2 text-xs text-slate-600">
                    {c.feedback.comment}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
