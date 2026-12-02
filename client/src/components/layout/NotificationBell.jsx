import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Inbox } from 'lucide-react';
import { notificationService } from '../../services/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import { truncate } from '../../utils/format.js';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ notifications: [], unread: 0 });
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const response = await notificationService.list({ limit: 6 });
      setData(response.data);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onClick = (event) => { if (!ref.current?.contains(event.target)) setOpen(false); };
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) load();
  };

  const markRead = async (event, id, link) => {
    event.stopPropagation();
    try {
      await notificationService.markRead(id);
      setData((current) => ({
        notifications: current.notifications.map((item) => (item._id === id ? { ...item, read: true } : item)),
        unread: Math.max(0, current.unread - 1),
      }));
      if (link) navigate(link);
    } catch (error) { toast.error(error.message); }
  };

  const markAll = async () => {
    try {
      await notificationService.markAllRead();
      setData((current) => ({ ...current, notifications: current.notifications.map((item) => ({ ...item, read: true })), unread: 0 }));
      toast.success('All notifications marked as read');
    } catch (error) { toast.error(error.message); }
  };

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={toggle} className="btn-secondary relative h-9 w-9 p-0" aria-label="Notifications" aria-haspopup="dialog" aria-controls="notification-panel" aria-expanded={open}>
        <Bell size={17} />
        {data.unread > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{data.unread}</span>}
      </button>
      {open && (
        <div id="notification-panel" role="dialog" aria-label="Notifications" className="absolute right-0 top-11 z-50 w-[min(90vw,360px)] animate-fade-in overflow-hidden rounded-xl border border-line bg-panel shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-ink">Notifications</p>
              <p className="text-xs text-muted">{data.unread} unread</p>
            </div>
            {data.unread > 0 && <button type="button" onClick={markAll} className="flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"><CheckCheck size={14} /> Mark all</button>}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {loading ? <p className="px-4 py-8 text-center text-sm text-muted">Loading…</p> : data.notifications.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-muted"><Inbox size={22} className="mx-auto mb-2" />You're all caught up.</div>
            ) : data.notifications.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={(event) => markRead(event, item._id, item.link)}
                className={`flex w-full gap-3 border-b border-line/60 px-4 py-3 text-left transition hover:bg-soft ${item.read ? '' : 'bg-brand-50/60 dark:bg-brand-950/30'}`}
              >
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read ? 'bg-line' : 'bg-brand-600'}`} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{item.title}</span>
                  <span className="block text-xs leading-relaxed text-muted">{truncate(item.message, 90)}</span>
                </span>
              </button>
            ))}
          </div>
          <Link to="/app/notifications" onClick={() => setOpen(false)} className="block px-4 py-3 text-center text-xs font-semibold text-brand-700 hover:bg-soft dark:text-brand-300">View all notifications</Link>
        </div>
      )}
    </div>
  );
}
