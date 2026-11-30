import { NavLink } from 'react-router-dom';
import { Flower2 } from 'lucide-react';
import { NAV_ITEMS } from '../utils/navItems';

export default function Sidebar({ onNavigate }) {
  return (
    <div className="glass h-full flex flex-col p-4">
      <div className="flex items-center gap-3 px-2 py-3 mb-4">
        <div className="neu-icon">
          <Flower2 size={22} />
        </div>
        <div>
          <p className="text-lg font-semibold tracking-tight text-gradient leading-tight">Bloom Her</p>
          <p className="text-xs text-muted">Grow Your Business, Smarter.</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium transition ${
                isActive ? 'neu-inset text-violet-600' : 'text-muted hover:bg-white/50'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="neu-inset p-3 mt-4">
        <p className="text-xs font-semibold">Quick tip</p>
        <p className="text-xs text-muted mt-1">
          Use AI Transactions to record a sale or expense by simply typing it in your own words.
        </p>
      </div>
    </div>
  );
}