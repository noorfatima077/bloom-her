import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

export default function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Pressing Escape closes the mobile menu
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-4 left-4 w-64">
        <Sidebar />
      </aside>

      {/* Mobile slide-in menu */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-violet-950/25 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute inset-y-3 left-3 w-64">
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-72 px-4 pt-3 pb-10">
        <Topbar onMenuClick={() => setDrawerOpen(true)} />
        <main className="mt-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}