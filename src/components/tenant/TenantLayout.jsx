import { Link } from 'react-router-dom';
import {
  Bell,
  ClipboardList,
  Home,
  LogOut,
  PlusCircle,
  RefreshCw,
  User,
} from 'lucide-react';
import { BrandMark } from '../common/BrandMark';

const RESIDENT_TABS = [
  { id: 'overview', label: 'My Home', icon: Home },
  { id: 'submit', label: 'Request a Repair', icon: PlusCircle },
  { id: 'complaints', label: 'My Requests', icon: ClipboardList },
  { id: 'feedback', label: 'Updates', icon: Bell },
  { id: 'profile', label: 'My Profile', icon: User },
];

/**
 * Calm top-bar segmented portal layout for Residents.
 */
export function TenantLayout({
  activeSection,
  onSelectSection,
  user,
  onLogout,
  onRefresh,
  isRefreshing,
  children,
}) {
  return (
    <div className="min-h-screen bg-stone-50 text-navy-900">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" aria-label="PropertyCare Home">
              <BrandMark tone="light" />
            </Link>
            <span className="hidden rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
              Resident
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-900 hover:bg-stone-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-slate-500 ${
                  isRefreshing ? 'animate-spin' : ''
                }`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-900 hover:bg-stone-50"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        {/* Segmented Navigation Bar */}
        <div className="border-t border-stone-100 bg-stone-50/70">
          <nav
            aria-label="Resident sections"
            className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 py-2 sm:px-6"
          >
            {RESIDENT_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectSection(tab.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:bg-white hover:text-navy-900'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      active ? 'text-electric-400' : 'text-slate-400'
                    }`}
                  />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <p className="text-xs text-slate-500">
            Signed in as <span className="font-medium text-navy-900">{user?.name}</span>
          </p>
        </div>
        {children}
      </main>
    </div>
  );
}
