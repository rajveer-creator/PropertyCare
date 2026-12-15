import { Link } from 'react-router-dom';
import { BrandMark } from '../common/BrandMark';

const CURRENT_YEAR = new Date().getFullYear();

const FOOTER_COLUMNS = [
  {
    heading: 'Product',
    links: [
      { label: 'Why PropertyCare', href: '/#problem-solution' },
      { label: 'How it works', href: '/#how-it-works' },
      { label: 'Who it is for', href: '/#roles' },
      { label: 'Features', href: '/#features' },
    ],
  },
  {
    heading: 'Portals',
    links: [
      { label: 'Resident Sign In', to: '/login?role=tenant' },
      { label: 'Manager Sign In', to: '/login?role=manager' },
      { label: 'Repair Staff Sign In', to: '/login?role=worker' },
      { label: 'Create Resident Account', to: '/get-started' },
    ],
  },
];

/**
 * Minimal, organized footer.
 */
export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-white text-slate-600">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <Link to="/" aria-label="PropertyCare Home">
              <BrandMark tone="light" />
            </Link>
            <p className="mt-3.5 max-w-sm text-sm leading-relaxed text-slate-600">
              Clear property maintenance for residents, building managers, and
              repair teams.
            </p>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading} className="md:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-navy-900">
                {col.heading}
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                {col.links.map((item) => (
                  <li key={item.label}>
                    {item.to ? (
                      <Link
                        to={item.to}
                        className="text-slate-600 transition-colors hover:text-navy-900"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <a
                        href={item.href}
                        className="text-slate-600 transition-colors hover:text-navy-900"
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-stone-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; {CURRENT_YEAR} PropertyCare. All rights reserved.</p>
          <p>Digital Property Maintenance</p>
        </div>
      </div>
    </footer>
  );
}
