import { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { Button } from '../common/Button';

/**
 * Buildings management & Resident assignment workspace.
 */
export function PropertiesSection({ properties, onDataChanged }) {
  const [selectedId, setSelectedId] = useState(properties[0]?.id || null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const [editName, setEditName] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editError, setEditError] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  const [tenantEmail, setTenantEmail] = useState('');
  const [memberError, setMemberError] = useState('');
  const [memberSuccess, setMemberSuccess] = useState('');
  const [memberLoading, setMemberLoading] = useState(false);

  const selectedProperty =
    properties.find((p) => p.id === selectedId) || properties[0] || null;

  const handleCreateProperty = async (e) => {
    e.preventDefault();
    setFormError('');

    if (name.trim().length < 2) {
      setFormError('Building name must be at least 2 characters.');
      return;
    }
    if (address.trim().length < 5) {
      setFormError('Please enter a complete street address.');
      return;
    }

    setFormLoading(true);
    try {
      const data = await apiRequest('/api/v1/properties', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          address: address.trim(),
          ...(description.trim() ? { description: description.trim() } : {}),
        }),
      });
      setName('');
      setAddress('');
      setDescription('');
      setShowCreateForm(false);
      setSelectedId(data.property.id);
      await onDataChanged();
    } catch (err) {
      setFormError(err.message || 'Could not add building.');
    } finally {
      setFormLoading(false);
    }
  };

  const openEditModal = (prop) => {
    setEditingProperty(prop);
    setEditName(prop.name);
    setEditAddress(prop.address);
    setEditDescription(prop.description || '');
    setEditError('');
  };

  const handleUpdateProperty = async (e) => {
    e.preventDefault();
    if (!editingProperty) return;
    setEditError('');

    if (editName.trim().length < 2) {
      setEditError('Building name must be at least 2 characters.');
      return;
    }
    if (editAddress.trim().length < 5) {
      setEditError('Please enter a complete street address.');
      return;
    }

    setEditLoading(true);
    try {
      await apiRequest(`/api/v1/properties/${editingProperty.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editName.trim(),
          address: editAddress.trim(),
          description: editDescription.trim() || null,
        }),
      });
      setEditingProperty(null);
      await onDataChanged();
    } catch (err) {
      setEditError(err.message || 'Could not update building.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleAddTenant = async (e) => {
    e.preventDefault();
    if (!selectedProperty) return;
    setMemberError('');
    setMemberSuccess('');

    const trimmedEmail = tenantEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setMemberError('Please enter a valid resident email address.');
      return;
    }

    setMemberLoading(true);
    try {
      const data = await apiRequest(
        `/api/v1/properties/${selectedProperty.id}/members`,
        {
          method: 'POST',
          body: JSON.stringify({ email: trimmedEmail }),
        }
      );
      setTenantEmail('');
      setMemberSuccess(
        `${data.membership.user.name} added to ${selectedProperty.name}.`
      );
      await onDataChanged();
    } catch (err) {
      setMemberError(err.message || 'Could not add resident.');
    } finally {
      setMemberLoading(false);
    }
  };

  const handleRemoveTenant = async (propertyId, userId) => {
    setMemberError('');
    setMemberSuccess('');
    try {
      await apiRequest(`/api/v1/properties/${propertyId}/members/${userId}`, {
        method: 'DELETE',
      });
      setMemberSuccess('Resident removed from building.');
      await onDataChanged();
    } catch (err) {
      setMemberError(err.message || 'Could not remove resident.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-600">
          Add buildings, update details, and link registered residents.
        </p>
        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => {
            setShowCreateForm((prev) => !prev);
            setFormError('');
          }}
        >
          {showCreateForm ? (
            <>
              <X className="h-4 w-4" />
              Close
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Add Building
            </>
          )}
        </Button>
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreateProperty}
          noValidate
          className="rounded-xl border border-stone-200 bg-white p-6"
        >
          <h2 className="text-base font-bold text-navy-900">
            Add a New Building
          </h2>

          {formError && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{formError}</span>
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prop-name"
                className="block text-xs font-semibold text-navy-900"
              >
                Building name
              </label>
              <input
                id="prop-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Oakwood Residences"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prop-address"
                className="block text-xs font-semibold text-navy-900"
              >
                Street address
              </label>
              <input
                id="prop-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="420 Elmwood Ave, Austin, TX"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prop-desc"
                className="block text-xs font-semibold text-navy-900"
              >
                Notes (optional)
              </label>
              <textarea
                id="prop-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="24 apartments with shared courtyard and front desk."
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2.5">
            <Button
              type="button"
              variant="outline-light"
              size="sm"
              onClick={() => setShowCreateForm(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={formLoading}
            >
              {formLoading ? 'Saving...' : 'Save Building'}
            </Button>
          </div>
        </form>
      )}

      {properties.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <Building2 className="mx-auto h-9 w-9 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-navy-900">
            No buildings yet
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Add your first building above to start linking residents and
            tracking repair requests.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white lg:col-span-7">
            <div className="border-b border-stone-100 px-5 py-3.5">
              <span className="text-xs font-semibold text-slate-500">
                Your Buildings ({properties.length})
              </span>
            </div>
            <div className="divide-y divide-stone-100">
              {properties.map((prop) => {
                const isSelected = selectedProperty?.id === prop.id;
                return (
                  <div
                    key={prop.id}
                    onClick={() => {
                      setSelectedId(prop.id);
                      setMemberError('');
                      setMemberSuccess('');
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-4 px-5 py-4 transition-colors ${
                      isSelected ? 'bg-stone-50' : 'hover:bg-stone-50/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isSelected ? 'bg-electric-500' : 'bg-stone-300'
                          }`}
                        />
                        <p className="truncate text-sm font-semibold text-navy-900">
                          {prop.name}
                        </p>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                        {prop.address}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-md bg-stone-100 px-2.5 py-1 text-xs font-medium text-navy-900">
                        {prop._count?.members ?? prop.members?.length ?? 0}{' '}
                        residents
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(prop);
                        }}
                        aria-label={`Edit ${prop.name}`}
                        className="cursor-pointer rounded-lg border border-stone-200 p-1.5 text-slate-500 hover:bg-white hover:text-navy-900"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {selectedProperty && (
            <div className="rounded-xl border border-stone-200 bg-white p-6 lg:col-span-5">
              <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <p className="text-xs font-semibold text-electric-500">
                    Building Details
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-navy-900">
                    {selectedProperty.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedProperty.address}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline-light"
                  size="sm"
                  onClick={() => openEditModal(selectedProperty)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </Button>
              </div>

              {selectedProperty.description && (
                <p className="mt-4 text-xs leading-relaxed text-slate-600">
                  {selectedProperty.description}
                </p>
              )}

              <form onSubmit={handleAddTenant} noValidate className="mt-6">
                <label
                  htmlFor="add-tenant-email"
                  className="block text-xs font-semibold text-navy-900"
                >
                  Add resident by email
                </label>

                {memberError && (
                  <div
                    role="alert"
                    className="mt-2 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                    <span>{memberError}</span>
                  </div>
                )}

                {memberSuccess && (
                  <div
                    role="status"
                    className="mt-2 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{memberSuccess}</span>
                  </div>
                )}

                <div className="mt-2 flex gap-2">
                  <input
                    id="add-tenant-email"
                    type="email"
                    required
                    value={tenantEmail}
                    onChange={(e) => setTenantEmail(e.target.value)}
                    placeholder="resident@example.com"
                    className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={memberLoading}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {memberLoading ? 'Adding...' : 'Add'}
                  </Button>
                </div>
              </form>

              <div className="mt-6 border-t border-stone-100 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Users className="h-3.5 w-3.5" />
                  Residents ({selectedProperty.members?.length || 0})
                </span>

                {!selectedProperty.members ||
                selectedProperty.members.length === 0 ? (
                  <p className="mt-3 rounded-lg border border-dashed border-stone-200 bg-stone-50 px-3.5 py-3 text-xs text-slate-500">
                    No residents added to this building yet.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {selectedProperty.members.map((m) => (
                      <li
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-stone-100 bg-stone-50 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-navy-900">
                            {m.user.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {m.user.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveTenant(selectedProperty.id, m.user.id)
                          }
                          aria-label={`Remove ${m.user.name}`}
                          className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {editingProperty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-editorial">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-base font-bold text-navy-900">
                Edit Building
              </h3>
              <button
                type="button"
                onClick={() => setEditingProperty(null)}
                aria-label="Close dialog"
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-stone-100 hover:text-navy-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateProperty} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="edit-prop-name"
                  className="block text-xs font-semibold text-navy-900"
                >
                  Building name
                </label>
                <input
                  id="edit-prop-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-prop-address"
                  className="block text-xs font-semibold text-navy-900"
                >
                  Address
                </label>
                <input
                  id="edit-prop-address"
                  type="text"
                  required
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-prop-desc"
                  className="block text-xs font-semibold text-navy-900"
                >
                  Notes
                </label>
                <textarea
                  id="edit-prop-desc"
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline-light"
                  size="sm"
                  onClick={() => setEditingProperty(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={editLoading}
                >
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
