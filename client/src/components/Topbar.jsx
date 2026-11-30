import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, LogOut } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { NAV_ITEMS } from '../utils/navItems';

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const current = NAV_ITEMS.find((item) => pathname.startsWith(item.to));
  const initial = user?.name?.charAt(0).toUpperCase() || '?';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="glass sticky top-3 z-30 flex items-center justify-between px-4 py-3">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="lg:hidden btn-soft px-3 py-2" aria-label="Open menu">
          <Menu size={20} />
        </button>
        <h1 className="text-lg font-semibold">{current ? current.label : 'Bloom Her'}</h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:block text-right leading-tight">
          <p className="text-sm font-medium">{user?.businessName}</p>
          <p className="text-xs text-muted">{user?.name}</p>
        </div>
        <div className="h-10 w-10 rounded-full bg-linear-to-br from-violet-400 to-pink-300 text-white flex items-center justify-center font-semibold">
          {initial}
        </div>
        <button onClick={handleLogout} className="btn-soft flex items-center gap-2 px-3 py-2 text-sm">
          <LogOut size={16} />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </header>
  );
}