import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardList,
  HardHat,
  Home,
  ListChecks,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from '../common/BrandMark';

export const MANAGER_NAV_ITEMS = [
  { id: 'overview', label: 'Home', icon: Home },
  { id: 'properties', label: 'Buildings', icon: Building2 },
  { id: 'tenants', label: 'Residents', icon: Users },
  { id: 'workers', label: 'Repair Staff', icon: HardHat },
  { id: 'complaints', label: 'Repair Requests', icon: ClipboardList },
  { id: 'tasks', label: 'Work Board', icon: ListChecks },
  { id: 'analytics', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

/**
 * Clean light architectural sidebar layout for Managers.
 */
export function ManagerLayout({
  activeSection,
  onSelectSection,
  user,
  onLogout,
  onRefresh,
  isRefreshing,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeItem =
    MANAGER_NAV_ITEMS.find((item) => item.id === activeSection) ||
    MANAGER_NAV_ITEMS[0];

  const handleNavClick = (id) => {
    onSelectSection(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white text-navy-900">
      <div>
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <Link to="/" aria-label="PropertyCare Home">
            <BrandMark tone="light" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-stone-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 pt-5">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Manager Workspace
          </p>
          <nav aria-label="Manager sections" className="mt-2.5 space-y-1">
            {MANAGER_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                    active
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:bg-stone-100 hover:text-navy-900'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-electric-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-stone-200 p-4">
        <div className="rounded-lg border border-stone-200 bg-stone-50 p-3.5">
          <p className="truncate text-xs font-semibold text-navy-900">
            {user?.name}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-500">
            {user?.email}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-2.5">
            <span className="text-[11px] font-medium text-slate-500">
              Manager
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-navy-900 hover:text-electric-500"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-stone-50 text-navy-900">
      <aside className="hidden w-64 shrink-0 border-r border-stone-200 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] border-r border-stone-200">
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-stone-50/95 px-4 py-3.5 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white p-2 text-navy-900 hover:bg-stone-100 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-navy-900 sm:text-xl">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-navy-900 transition-colors hover:bg-stone-100 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-slate-500 ${
                isRefreshing ? 'animate-spin' : ''
              }`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
