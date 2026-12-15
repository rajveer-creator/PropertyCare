import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  LogOut,
  RefreshCw,
  User,
} from 'lucide-react';
import { BrandMark } from '../common/BrandMark';

const STAFF_TABS = [
  { id: 'overview', label: 'My Work', icon: ClipboardList },
  { id: 'tasks', label: "Today's Jobs", icon: CalendarClock },
  { id: 'completed', label: 'Completed Work', icon: CheckCircle2 },
  { id: 'profile', label: 'My Profile', icon: User },
];

/**
 * Compact deep-navy header + field pill navigation for Repair Staff.
 */
export function WorkerLayout({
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
      <header className="sticky top-0 z-40 bg-navy-900 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" aria-label="PropertyCare Home">
              <BrandMark tone="dark" />
            </Link>
            <span className="hidden rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-lavender-200 sm:inline-block">
              Repair Staff
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-navy-800 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-700 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-slate-300 ${
                  isRefreshing ? 'animate-spin' : ''
                }`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-navy-800 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-700"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-300" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        <div className="border-t border-white/10 bg-navy-950/50">
          <nav
            aria-label="Repair Staff sections"
            className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 py-2.5 sm:px-6"
          >
            {STAFF_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectSection(tab.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-electric-500 text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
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
