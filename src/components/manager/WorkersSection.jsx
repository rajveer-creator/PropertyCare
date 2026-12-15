import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HardHat,
  Mail,
  Phone,
  Plus,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { formatTaskStatus, getStatusBadgeStyle } from '../../utils/labels';
import { Button } from '../common/Button';

/**
 * Repair Staff directory, detail view, and staff account creation.
 */
export function WorkersSection({ workers, onDataChanged }) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(workers[0]?.id || null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const filteredWorkers = workers.filter((w) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      w.name.toLowerCase().includes(q) || w.email.toLowerCase().includes(q)
    );
  });

  const selectedWorker =
    workers.find((w) => w.id === selectedId) || filteredWorkers[0] || null;

  const handleCreateWorker = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (name.trim().length < 2) {
      setError('Staff name must be at least 2 characters.');
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(
        'Use at least 8 characters with at least one letter and one number.'
      );
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/v1/users/workers', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: trimmedEmail,
          password,
          ...(phone.trim() ? { phone: phone.trim() } : {}),
        }),
      });
      setSuccess(`${data.user.name} added to Repair Staff.`);
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setShowAddForm(false);
      setSelectedId(data.user.id);
      await onDataChanged();
    } catch (err) {
      setError(err.message || 'Could not add repair staff.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-600">
          Add repair staff accounts and check their current workload.
        </p>
        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setError('');
          }}
        >
          {showAddForm ? (
            <>
              <X className="h-4 w-4" />
              Close
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Add Repair Staff
            </>
          )}
        </Button>
      </div>

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleCreateWorker}
          noValidate
          className="rounded-xl border border-stone-200 bg-white p-6"
        >
          <h2 className="text-base font-bold text-navy-900">
            Add Repair Staff Member
          </h2>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="mgr-worker-name"
                className="block text-xs font-semibold text-navy-900"
              >
                Full name
              </label>
              <input
                id="mgr-worker-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Marcus Vance"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="mgr-worker-email"
                className="block text-xs font-semibold text-navy-900"
              >
                Email address
              </label>
              <input
                id="mgr-worker-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="m.vance@propertycare.io"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="mgr-worker-phone"
                className="block text-xs font-semibold text-navy-900"
              >
                Phone (optional)
              </label>
              <input
                id="mgr-worker-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 0192"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="mgr-worker-password"
                className="block text-xs font-semibold text-navy-900"
              >
                Initial password
              </label>
              <input
                id="mgr-worker-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters with letter & number"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2.5">
            <Button
              type="button"
              variant="outline-light"
              size="sm"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={loading}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {loading ? 'Adding...' : 'Add Staff Member'}
            </Button>
          </div>
        </form>
      )}

      {workers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <HardHat className="mx-auto h-9 w-9 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-navy-900">
            No repair staff yet.
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Add your first repair staff member so you can assign work orders.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-3.5">
              <span className="text-xs font-semibold text-slate-500">
                Repair Staff ({filteredWorkers.length})
              </span>
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search staff..."
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pr-3 pl-8 text-xs text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="divide-y divide-stone-100">
              {filteredWorkers.map((w) => {
                const isSelected = selectedWorker?.id === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedId(w.id)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${
                      isSelected ? 'bg-stone-50' : 'hover:bg-stone-50/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy-900">
                        {w.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {w.email}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-stone-100 px-2.5 py-1 text-xs font-medium text-navy-900">
                      {w._count?.tasksAssignedTo ?? 0} jobs
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedWorker && (
            <div className="rounded-xl border border-stone-200 bg-white p-6 lg:col-span-5">
              <p className="text-xs font-semibold text-electric-500">
                Staff Details
              </p>
              <h3 className="mt-1 text-lg font-bold text-navy-900">
                {selectedWorker.name}
              </h3>

              <div className="mt-4 space-y-2 border-b border-stone-100 pb-4 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {selectedWorker.email}
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {selectedWorker.phone || 'No phone provided'}
                </p>
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold text-slate-600">
                  Recent Assigned Jobs
                </p>
                {!selectedWorker.tasksAssignedTo ||
                selectedWorker.tasksAssignedTo.length === 0 ? (
                  <p className="mt-3 rounded-lg border border-dashed border-stone-200 bg-stone-50 px-3.5 py-3 text-xs text-slate-500">
                    No jobs assigned to this staff member yet.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {selectedWorker.tasksAssignedTo.map((task) => (
                      <li
                        key={task.id}
                        className="rounded-lg border border-stone-100 bg-stone-50 px-3 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-medium text-navy-900">
                            {task.complaint?.complaintNumber}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${getStatusBadgeStyle(
                              task.status
                            )}`}
                          >
                            {formatTaskStatus(task.status)}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-slate-600">
                          {task.complaint?.title}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
