import { useState } from 'react';
import { Eye, Trash2, UserCog } from 'lucide-react';
import { userService } from '../services/index.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import SearchInput from '../components/ui/SearchInput.jsx';
import Badge from '../components/ui/Badge.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import Modal from '../components/ui/Modal.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';
import { formatDate } from '../utils/format.js';

export default function MembersPage() {
  const { user: current, can } = useAuth();
  const toast = useToast();
  const admin = can('admin');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [active, setActive] = useState('');
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const debouncedQuery = useDebounce(query, 300);

  const users = useFetch(() => userService.list({
    q: debouncedQuery || undefined,
    role: role || undefined,
    isActive: active || undefined,
    page,
    limit: 12,
  }), [debouncedQuery, role, active, page]);
  const detail = useFetch(() => (detailId ? userService.get(detailId) : Promise.resolve(null)), [detailId]);

  const mutate = async (id, payload, message) => {
    setBusy(true);
    try {
      await userService.update(id, payload);
      toast.success(message);
      users.refresh();
      if (detailId === id) detail.refresh();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await userService.remove(deleting._id);
      toast.success('Member account removed');
      setDeleting(null);
      users.refresh();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };

  const detailUser = detail.data?.data?.user;

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="page-title">Library members</h1>
        <p className="mt-1 text-sm text-muted">Manage accounts, roles and account status across the library.</p>
      </div>

      <div className="card overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 md:grid-cols-3">
          <SearchInput value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="Search name or email…" />
          <select className="input" value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }} aria-label="Filter by role">
            <option value="">All roles</option><option value="member">Members</option><option value="librarian">Librarians</option><option value="admin">Administrators</option>
          </select>
          <select className="input" value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }} aria-label="Filter by account status">
            <option value="">Any status</option><option value="true">Active</option><option value="false">Deactivated</option>
          </select>
        </div>

        {users.loading ? <LoadingState label="Loading members…" rows={6} /> : users.error ? <ErrorState message={users.error.message} onRetry={users.refresh} /> : users.data?.data?.users.length === 0 ? (
          <EmptyState title="No members found" description="Adjust your filters or register a new member from the sign-up page." />
        ) : (
          <>
            <div className="table-wrap"><table className="table">
              <thead><tr><th className="th">Member</th><th className="th">Role</th><th className="th">Status</th><th className="th">Joined</th><th className="th text-right">Actions</th></tr></thead>
              <tbody>
                {users.data.data.users.map((member) => (
                  <tr key={member._id} className="tr-hover">
                    <td className="td"><div className="flex items-center gap-3"><Avatar name={member.name} size="sm" /><div><p className="font-medium text-ink">{member.name}{member._id === current._id && <span className="ml-1 text-xs text-muted">(you)</span>}</p><p className="text-xs text-muted">{member.email}</p></div></div></td>
                    <td className="td">{admin && member._id !== current._id ? (
                      <select
                        value={member.role}
                        disabled={busy}
                        onChange={(event) => mutate(member._id, { role: event.target.value }, 'Role updated')}
                        className="input h-8 w-32 py-0 text-xs"
                        aria-label={`Change role for ${member.name}`}
                      ><option value="member">Member</option><option value="librarian">Librarian</option><option value="admin">Admin</option></select>
                    ) : <Badge tone={member.role}>{member.role}</Badge>}</td>
                    <td className="td"><Badge tone={member.isActive ? 'active' : 'overdue'}>{member.isActive ? 'Active' : 'Deactivated'}</Badge></td>
                    <td className="td text-muted">{formatDate(member.createdAt)}</td>
                    <td className="td"><div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setDetailId(member._id)}><Eye size={14} /> View</Button>
                      {admin && member._id !== current._id && <>
                        <Button variant="ghost" size="sm" disabled={busy} onClick={() => mutate(member._id, { isActive: !member.isActive }, member.isActive ? 'Account deactivated' : 'Account activated')}><UserCog size={14} /> {member.isActive ? 'Deactivate' : 'Activate'}</Button>
                        <Button variant="ghost" size="sm" className="text-rose-600 dark:text-rose-400" onClick={() => setDeleting(member)}><Trash2 size={14} /></Button>
                      </>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <Pagination meta={users.data.meta} page={page} onPage={setPage} />
          </>
        )}
      </div>

      <Modal open={Boolean(detailId)} onClose={() => setDetailId(null)} title="Member details" description="Account information and borrowing history">
        {detail.loading ? <p className="py-8 text-center text-sm text-muted">Loading…</p> : detail.error ? <p className="py-8 text-center text-sm text-rose-600">{detail.error.message}</p> : detailUser ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4"><Avatar name={detailUser.name} size="lg" /><div><p className="font-display text-xl font-semibold text-ink">{detailUser.name}</p><p className="text-sm text-muted">{detailUser.email}</p><div className="mt-2 flex gap-2"><Badge tone={detailUser.role}>{detailUser.role}</Badge><Badge tone={detailUser.isActive ? 'active' : 'overdue'}>{detailUser.isActive ? 'Active' : 'Deactivated'}</Badge></div></div></div>
            <dl className="grid gap-3 rounded-lg bg-soft p-4 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-muted">Phone</dt><dd className="text-ink">{detailUser.phone || 'Not provided'}</dd></div>
              <div><dt className="text-xs text-muted">Joined</dt><dd className="text-ink">{formatDate(detailUser.createdAt)}</dd></div>
              <div><dt className="text-xs text-muted">Active loans</dt><dd className="text-ink">{detail.data.data.loans.active || 0}</dd></div>
              <div><dt className="text-xs text-muted">Returned loans</dt><dd className="text-ink">{detail.data.data.loans.returned || 0}</dd></div>
            </dl>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} title="Remove this member?" message={`The account for "${deleting?.name || ''}" will be permanently removed. Members with active loans cannot be deleted.`} confirmLabel="Remove member" loading={busy} />
    </div>
  );
}
