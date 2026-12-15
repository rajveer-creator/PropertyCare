import { useState } from 'react';
import { AlertCircle, Building2, Image as ImageIcon, Send } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { Button } from '../common/Button';

const CATEGORIES = [
  'Plumbing',
  'Electrical',
  'HVAC',
  'Structural',
  'Appliance',
  'Security',
  'General',
];

const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
];

/**
 * Request a Repair form restricted to buildings where the Resident is a member.
 */
export function SubmitComplaintSection({
  properties,
  initialPropertyId,
  onCreated,
}) {
  const [propertyId, setPropertyId] = useState(
    initialPropertyId || properties[0]?.id || ''
  );
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Plumbing');
  const [priority, setPriority] = useState('MEDIUM');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (properties.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
        <Building2 className="mx-auto h-9 w-9 text-slate-400" />
        <h2 className="mt-3 text-base font-bold text-navy-900">
          Building link required
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Ask your manager to add your email to your building before requesting
          a repair.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const targetPropertyId = propertyId || properties[0]?.id;
    if (!targetPropertyId) {
      setError('Please select a building.');
      return;
    }

    if (title.trim().length < 4) {
      setError('Please enter a short title (at least 4 characters).');
      return;
    }

    if (description.trim().length < 10) {
      setError('Please describe the problem in at least 10 characters.');
      return;
    }

    const trimmedImg = imageUrl.trim();
    if (trimmedImg && !/^https?:\/\/.+/i.test(trimmedImg)) {
      setError('Photo link must start with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/v1/complaints', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: targetPropertyId,
          title: title.trim(),
          category,
          priority,
          description: description.trim(),
          ...(trimmedImg ? { imageUrl: trimmedImg } : {}),
        }),
      });

      setTitle('');
      setDescription('');
      setImageUrl('');
      await onCreated(data.complaint.id);
    } catch (err) {
      setError(err.message || 'Could not send your request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
      <h1 className="text-xl font-bold text-navy-900">Request a Repair</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tell us what needs fixing and we will notify your building manager.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="complaint-property"
              className="block text-xs font-semibold text-navy-900"
            >
              Building
            </label>
            <select
              id="complaint-property"
              value={propertyId || properties[0]?.id || ''}
              onChange={(e) => setPropertyId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="complaint-category"
              className="block text-xs font-semibold text-navy-900"
            >
              Category
            </label>
            <select
              id="complaint-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="complaint-title"
            className="block text-xs font-semibold text-navy-900"
          >
            What needs fixing?
          </label>
          <input
            id="complaint-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Kitchen sink pipe dripping"
            className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-navy-900">
            How urgent is it?
          </span>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRIORITIES.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPriority(p.value)}
                className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  priority === p.value
                    ? 'border-navy-900 bg-navy-900 text-white'
                    : 'border-stone-200 bg-stone-50 text-slate-600 hover:bg-stone-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="complaint-desc"
            className="block text-xs font-semibold text-navy-900"
          >
            Details
          </label>
          <textarea
            id="complaint-desc"
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Where is the problem and when did it start?"
            className="mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="complaint-image"
            className="block text-xs font-semibold text-navy-900"
          >
            Photo link (optional)
          </label>
          <div className="relative mt-1.5">
            <ImageIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="complaint-image"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className="w-full rounded-lg border border-stone-200 bg-stone-50 py-2.5 pr-3.5 pl-10 text-sm text-navy-900 focus:border-electric-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-stone-100 pt-5">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Sending...' : 'Send Request'}
          </Button>
        </div>
      </form>
    </div>
  );
}
