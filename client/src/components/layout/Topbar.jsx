import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Search, Settings as SettingsIcon, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import ThemeToggle from '../ThemeToggle.jsx';
import Avatar from '../ui/Avatar.jsx';
import NotificationBell from './NotificationBell.jsx';

export default function Topbar({ onMenu }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onClick = (event) => { if (!menuRef.current?.contains(event.target)) setMenuOpen(false); };
    const onKeyDown = (event) => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const search = (event) => {
    event.preventDefault();
    navigate(`/app/books?q=${encodeURIComponent(query.trim())}`);
  };

  const doLogout = async () => {
    await logout();
    toast.info('You have been signed out');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-panel/95 px-4 backdrop-blur sm:px-6">
      <button type="button" onClick={onMenu} className="btn-secondary h-9 w-9 p-0 lg:hidden" aria-label="Open navigation"><Menu size={18} /></button>
      <form onSubmit={search} className="relative hidden max-w-md flex-1 sm:block">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search the catalog…"
          className="input h-9 pl-9"
          aria-label="Search the catalog"
        />
      </form>
      <div className="flex-1 sm:hidden" />
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <NotificationBell />
        <div className="relative" ref={menuRef}>
          <button type="button" onClick={() => setMenuOpen((value) => !value)} className="flex items-center gap-2 rounded-lg p-1 pr-2 transition hover:bg-soft" aria-label="Account menu" aria-haspopup="menu" aria-controls="account-menu" aria-expanded={menuOpen}>
            <Avatar name={user?.name} size="sm" />
            <span className="hidden text-sm font-semibold text-ink md:block">{user?.name?.split(' ')[0]}</span>
            <ChevronDown size={14} className="text-muted" />
          </button>
          {menuOpen && (
            <div id="account-menu" role="menu" aria-label="Account menu" className="absolute right-0 top-11 z-50 w-56 animate-fade-in overflow-hidden rounded-xl border border-line bg-panel py-1 shadow-xl">
              <div className="border-b border-line px-4 py-3">
                <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                <p className="truncate text-xs text-muted">{user?.email}</p>
              </div>
              <Link to="/app/profile" role="menuitem" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm text-ink hover:bg-soft"><UserRound size={16} />My profile</Link>
              <Link to="/app/settings" role="menuitem" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm text-ink hover:bg-soft"><SettingsIcon size={16} />Settings</Link>
              <button type="button" role="menuitem" onClick={doLogout} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"><LogOut size={16} />Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
