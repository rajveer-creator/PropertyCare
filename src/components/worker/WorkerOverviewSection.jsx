import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Wrench,
} from 'lucide-react';
import {
  formatPriority,
  formatTaskStatus,
  getPriorityBadgeStyle,
  getStatusBadgeStyle,
} from '../../utils/labels';
import { Button } from '../common/Button';
import { AnimatedStat } from '../manager/AnimatedStat';

/**
 * Repair Staff My Work summary view.
 */
export function WorkerOverviewSection({
  dashboardData,
  onSelectTask,
  onNavigateSection,
}) {
  const summary = dashboardData?.summary || {};
  const activeTasks = dashboardData?.activeTasks || [];

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">
          My Work
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Jobs assigned to you across managed buildings.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatedStat
          label="Total Jobs"
          value={summary.totalTasks ?? 0}
          hint="All assigned work"
          icon={ClipboardList}
          accent="navy"
        />
        <AnimatedStat
          label="Assigned"
          value={summary.assignedCount ?? 0}
          hint="Ready to start"
          icon={Clock}
        />
        <AnimatedStat
          label="Being Fixed"
          value={summary.inProgressCount ?? 0}
          hint="Currently working on"
          icon={Wrench}
        />
        <AnimatedStat
          label="Fixed"
          value={summary.completedCount ?? 0}
          hint="Completed jobs"
          icon={CheckCircle2}
        />
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-navy-900">Active Jobs</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tap any job to view details and update progress
            </p>
          </div>
          <Button
            type="button"
            variant="dark"
            size="sm"
            onClick={() => onNavigateSection('tasks')}
          >
            All Jobs
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {activeTasks.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-stone-200 bg-stone-50 p-10 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-navy-900">
              No active jobs right now.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              New work assigned by your manager will show up here.
            </p>
          </div>
        ) : (
          <div className="mt-2 divide-y divide-stone-100">
            {activeTasks.slice(0, 5).map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onSelectTask(task.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left transition-colors hover:bg-stone-50/70"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-electric-500">
                      {task.complaint?.complaintNumber}
                    </span>
                    <p className="truncate text-sm font-semibold text-navy-900">
                      {task.complaint?.title}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {task.complaint?.property?.name}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${getPriorityBadgeStyle(
                        task.complaint?.priority
                      )}`}
                    >
                      {formatPriority(task.complaint?.priority)}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${getStatusBadgeStyle(
                        task.status
                      )}`}
                    >
                      {formatTaskStatus(task.status)}
                    </span>
                  </div>
                  {task.dueDate && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Calendar className="h-3 w-3" />
                      Due {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
