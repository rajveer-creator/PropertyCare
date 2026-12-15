import { Outlet } from 'react-router-dom';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';

/**
 * Primary public application shell on warm off-white surface.
 */
export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-navy-900">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
