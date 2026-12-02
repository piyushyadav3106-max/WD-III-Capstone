import { NavLink } from 'react-router-dom';
import {
  Activity, Bell, BookMarked, BookOpen, ClipboardList, LayoutDashboard, Settings, Users, X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import Logo from './Logo.jsx';

const workspace = [
  { label: 'Overview', path: '/app/dashboard', icon: LayoutDashboard, roles: ['admin', 'librarian', 'member'] },
  { label: 'Catalog', path: '/app/books', icon: BookOpen, roles: ['admin', 'librarian', 'member'] },
  { label: 'Loans', path: '/app/loans', icon: ClipboardList, roles: ['admin', 'librarian', 'member'] },
  { label: 'Members', path: '/app/members', icon: Users, roles: ['admin', 'librarian'] },
  { label: 'Categories', path: '/app/categories', icon: BookMarked, roles: ['admin', 'librarian'] },
  { label: 'Activity log', path: '/app/activity', icon: Activity, roles: ['admin', 'librarian'] },
];

const account = [
  { label: 'Notifications', path: '/app/notifications', icon: Bell, roles: ['admin', 'librarian', 'member'] },
  { label: 'Settings', path: '/app/settings', icon: Settings, roles: ['admin', 'librarian', 'member'] },
];

function NavGroup({ title, items, role, onNavigate }) {
  const visible = items.filter((item) => item.roles.includes(role));
  if (!visible.length) return null;
  return (
    <div className="mb-6">
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-muted">{title}</p>
      <nav className="space-y-1">
        {visible.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/app/dashboard'}
            onClick={onNavigate}
            className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? 'bg-brand-700 text-white shadow-sm' : 'text-muted hover:bg-soft hover:text-ink'}`}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  return (
    <>
      {open && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-panel transition-transform duration-200 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <Logo to="/app/dashboard" />
          <button type="button" className="rounded p-1 text-muted hover:bg-soft lg:hidden" onClick={onClose} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <NavGroup title="Workspace" items={workspace} role={user?.role} onNavigate={onClose} />
          <NavGroup title="Account" items={account} role={user?.role} onNavigate={onClose} />
        </div>
        <div className="border-t border-line p-4">
          <p className="text-xs leading-relaxed text-muted">
            <span className="font-semibold capitalize text-ink">{user?.role}</span> account<br />
            LibraTrack v1.0
          </p>
        </div>
      </aside>
    </>
  );
}
