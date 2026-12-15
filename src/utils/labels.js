/**
 * Human-friendly UI label mappings.
 * Backend APIs and Prisma enums remain unchanged; these map internal codes to natural English.
 */

export const ROLE_LABELS = {
  PROPERTY_MANAGER: 'Manager',
  TENANT: 'Resident',
  WORKER: 'Repair Staff',
};

export const COMPLAINT_STATUS_LABELS = {
  PENDING: 'Waiting',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'Being Fixed',
  RESOLVED: 'Fixed',
  CANCELLED: 'Cancelled',
};

export const TASK_STATUS_LABELS = {
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'Being Fixed',
  COMPLETED: 'Fixed',
};

export const PRIORITY_LABELS = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

export function formatRole(role) {
  return ROLE_LABELS[role] || role;
}

export function formatComplaintStatus(status) {
  return COMPLAINT_STATUS_LABELS[status] || status;
}

export function formatTaskStatus(status) {
  return TASK_STATUS_LABELS[status] || status;
}

export function formatPriority(priority) {
  return PRIORITY_LABELS[priority] || priority;
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case 'RESOLVED':
    case 'COMPLETED':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'IN_PROGRESS':
      return 'bg-blue-50 text-electric-600 border-blue-200';
    case 'ASSIGNED':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'CANCELLED':
      return 'bg-stone-100 text-slate-600 border-stone-200';
    case 'PENDING':
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export function getPriorityBadgeStyle(priority) {
  switch (priority) {
    case 'URGENT':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'HIGH':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'MEDIUM':
      return 'bg-blue-50 text-electric-600 border-blue-200';
    case 'LOW':
    default:
      return 'bg-stone-100 text-slate-600 border-stone-200';
  }
}
