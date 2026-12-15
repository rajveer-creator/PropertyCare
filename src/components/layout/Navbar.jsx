import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { getDashboardPath, useAuth } from '../../hooks/useAuth';
import { useScrollPosition } from '../../hooks/useScrollPosition';
import { cn } from '../../utils/cn';
import { BrandMark } from '../common/BrandMark';
import { Button } from '../common/Button';

const NAV_ITEMS = [
  { label: 'Why PropertyCare', id: 'problem-solution' },
  { label: 'How it works', id: 'how-it-works' },
  { label: 'Who it is for', id: 'roles' },
  { label: 'Features', id: 'features' },
];

/**
 * Clean, understated navigation bar on warm off-white.
 */
export function Navbar() {
  const isScrolled = useScrollPosition(16);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleSectionClick = (sectionId) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-colors duration-200',
        isScrolled
          ? 'border-b border-stone-200 bg-white/95 py-3.5 backdrop-blur-sm'
          : 'border-b border-stone-200/60 bg-stone-50/90 py-4 backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          aria-label="PropertyCare Home"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark tone="light" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSectionClick(item.id)}
              className="cursor-pointer text-sm font-medium text-slate-600 transition-colors hover:text-navy-900"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              <Button to={getDashboardPath(user.role)} variant="primary" size="sm">
                Open Dashboard
              </Button>
              <Button
                type="button"
                onClick={handleLogout}
                variant="outline-light"
                size="sm"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button to="/login" variant="outline-light" size="sm">
                Sign in
              </Button>
              <Button to="/get-started" variant="primary" size="sm">
                Create account
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white p-2 text-navy-900 hover:bg-stone-100 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-5 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSectionClick(item.id)}
                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-navy-900 hover:bg-stone-100"
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-stone-200 pt-4">
            {user ? (
              <>
                <Button
                  to={getDashboardPath(user.role)}
                  variant="primary"
                  size="md"
                  onClick={() => setMobileOpen(false)}
                >
                  Open Dashboard
                </Button>
                <Button
                  type="button"
                  variant="outline-light"
                  size="md"
                  onClick={handleLogout}
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Button
                  to="/login"
                  variant="outline-light"
                  size="md"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign in
                </Button>
                <Button
                  to="/get-started"
                  variant="primary"
                  size="md"
                  onClick={() => setMobileOpen(false)}
                >
                  Create account
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
