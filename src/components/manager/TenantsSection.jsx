import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { Button } from '../common/Button';

/**
 * Residents directory & building assignment view.
 */
export function TenantsSection({ memberships, properties, onDataChanged }) {
  const [search, setSearch] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState(
    properties[0]?.id || ''
  );
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = memberships.filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      m.user.name.toLowerCase().includes(q) ||
      m.user.email.toLowerCase().includes(q) ||
      m.property.name.toLowerCase().includes(q)
    );
  });

  const handleAssignTenant = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const targetPropertyId = selectedPropertyId || properties[0]?.id;
    if (!targetPropertyId) {
      setError('Add a building first before adding residents.');
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid resident email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest(
        `/api/v1/properties/${targetPropertyId}/members`,
        {
          method: 'POST',
          body: JSON.stringify({ email: trimmedEmail }),
        }
      );
      setEmail('');
      setSuccess(
        `Added ${data.membership.user.name} to ${data.membership.property.name}.`
      );
      await onDataChanged();
    } catch (err) {
      setError(err.message || 'Could not add resident.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (propertyId, userId) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/v1/properties/${propertyId}/members/${userId}`, {
        method: 'DELETE',
      });
      setSuccess('Resident removed from building.');
      await onDataChanged();
    } catch (err) {
      setError(err.message || 'Could not remove resident.');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAssignTenant}
        noValidate
        className="rounded-xl border border-stone-200 bg-white p-6"
      >
        <h2 className="text-base font-bold text-navy-900">
          Add Resident to a Building
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Enter the email address the resident used to create their account.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <select
              aria-label="Select building"
              value={selectedPropertyId || properties[0]?.id || ''}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
            >
              {properties.length === 0 ? (
                <option value="">No buildings available</option>
              ) : (
                properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="sm:col-span-5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="resident@example.com"
              className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={submitting || properties.length === 0}
              className="w-full"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Adding...' : 'Add'}
            </Button>
          </div>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <span className="text-xs font-semibold text-slate-500">
            Residents ({filtered.length})
          </span>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resident or building..."
              className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pr-3 pl-8 text-xs text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-navy-900">
              No residents yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Add a resident above to link them to a building.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-100 bg-stone-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Building</th>
                  <th className="px-5 py-3">Added</th>
                  <th className="px-5 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3.5 font-medium text-navy-900">
                      {m.user.name}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {m.user.email}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-navy-900">
                      {m.property.name}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemove(m.property.id, m.user.id)}
                        aria-label={`Remove ${m.user.name}`}
                        className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
