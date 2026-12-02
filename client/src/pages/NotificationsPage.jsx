import { useState } from 'react';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { notificationService } from '../services/index.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';
import { formatDateTime } from '../utils/format.js';

const toneFor = { loan: 'sky', return: 'active', overdue: 'overdue', account: 'violet', system: 'neutral' };

export default function NotificationsPage() {
  const toast = useToast();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const notifications = useFetch(() => notificationService.list({ unread: unreadOnly, page, limit: 12 }), [unreadOnly, page]);

  const markRead = async (id) => {
    setBusy(id);
    try { await notificationService.markRead(id); notifications.refresh(); }
    catch (error) { toast.error(error.message); } finally { setBusy(null); }
  };

  const markAll = async () => {
    setBusy('all');
    try { const response = await notificationService.markAllRead(); toast.success(`${response.data.updated} notification(s) marked as read`); notifications.refresh(); }
    catch (error) { toast.error(error.message); } finally { setBusy(null); }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(deleting._id);
    try { await notificationService.remove(deleting._id); toast.success('Notification removed'); setDeleting(null); notifications.refresh(); }
    catch (error) { toast.error(error.message); } finally { setBusy(null); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="page-title">Notifications</h1><p className="mt-1 text-sm text-muted">Updates about your loans, account and library activity.</p></div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => { setUnreadOnly((value) => !value); setPage(1); }}>{unreadOnly ? 'Show all' : 'Unread only'}</Button>
          <Button variant="secondary" onClick={markAll} loading={busy === 'all'}><CheckCheck size={15} /> Mark all read</Button>
        </div>
      </div>

      {notifications.loading ? <LoadingState label="Loading notifications…" rows={5} /> : notifications.error ? <ErrorState message={notifications.error.message} onRetry={notifications.refresh} /> : notifications.data?.data?.notifications.length === 0 ? (
        <EmptyState icon={Bell} title="Nothing to show" description={unreadOnly ? 'You have no unread notifications.' : 'Your notifications will appear here when there is activity on your account.'} />
      ) : (
        <div className="card overflow-hidden">
          <ul className="divide-y divide-line/70">
            {notifications.data.data.notifications.map((item) => (
              <li key={item._id} className={`flex flex-wrap items-start gap-3 px-5 py-4 ${item.read ? '' : 'bg-brand-50/50 dark:bg-brand-950/20'}`}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read ? 'bg-line' : 'bg-brand-600'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-ink">{item.title}</p><Badge tone={toneFor[item.type] || 'neutral'}>{item.type}</Badge></div>
                  <p className="mt-1 text-sm text-muted">{item.message}</p>
                  <p className="mt-1 text-xs text-muted">{formatDateTime(item.createdAt)}</p>
                </div>
                <div className="flex gap-1">
                  {!item.read && <Button variant="ghost" size="sm" onClick={() => markRead(item._id)} disabled={busy === item._id}><Check size={14} /> Mark read</Button>}
                  <Button variant="ghost" size="sm" className="text-rose-600 dark:text-rose-400" onClick={() => setDeleting(item)} disabled={busy === item._id} aria-label="Delete notification"><Trash2 size={14} /></Button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination meta={notifications.data.meta} page={page} onPage={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        title="Delete this notification?"
        message={`"${deleting?.title || ''}" will be removed from your notification centre.`}
        confirmLabel="Delete notification"
        loading={busy === deleting?._id}
      />
    </div>
  );
}
