import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, BookMarked, CalendarDays, ClipboardList, Info, MapPin, Pencil, Plus, Trash2,
} from 'lucide-react';
import { bookService, loanService, userService } from '../services/index.js';
import { useFetch } from '../hooks/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { Select } from '../components/ui/Field.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import { formatDate } from '../utils/format.js';

export default function BookDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const toast = useToast();
  const staff = can('admin', 'librarian');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [borrowFor, setBorrowFor] = useState('');
  const book = useFetch(() => bookService.get(id), [id]);
  const history = useFetch(() => staff ? bookService.loans(id, { limit: 5 }) : Promise.resolve({ data: { loans: [] } }), [id, staff]);
  const members = useFetch(() => (staff
    ? userService.list({ role: 'member', isActive: 'true', limit: 100 })
    : Promise.resolve({ data: { users: [] } })), [staff]);
  const payload = book.data?.data;
  const item = payload?.book;
  const memberList = members.data?.data?.users || [];
  const selectedMember = memberList.find((member) => member._id === borrowFor);

  const borrow = async () => {
    if (staff && !borrowFor) {
      toast.error('Choose the member this book should be issued to');
      return;
    }
    setBusy(true);
    try {
      await loanService.borrow({ bookId: id, ...(staff ? { userId: borrowFor } : {}) });
      toast.success(staff ? `"${item.title}" has been issued to ${selectedMember?.name || 'the selected member'}` : `"${item.title}" has been added to your loans`);
      setBorrowFor('');
      book.refresh();
      history.refresh();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await bookService.remove(id);
      toast.success('Book removed from the catalog');
      navigate('/app/books');
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };

  if (book.loading) return <LoadingState label="Loading book details…" rows={5} />;
  if (book.error) return <ErrorState message={book.error.message} onRetry={book.refresh} />;
  if (!item) return null;

  const available = item.copiesAvailable > 0;
  const loanHistory = history.data?.data?.loans || [];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/app/books" className="btn-ghost px-1"><ArrowLeft size={16} /> Back to catalog</Link>
        {staff && <div className="flex gap-2"><Link to={`/app/books/${id}/edit`} className="btn-secondary"><Pencil size={15} /> Edit</Link><Button variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={15} /> Delete</Button></div>}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-6 p-6 sm:flex-row">
            <div className="flex h-56 w-40 shrink-0 items-center justify-center rounded-md text-3xl font-bold text-white shadow-md" style={{ backgroundColor: item.coverColor || '#0f766e' }}>
              <span className="font-display tracking-widest">{item.title.slice(0, 2).toUpperCase()}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><Badge>{item.category?.name || 'Uncategorised'}</Badge><Badge tone={available ? 'active' : 'overdue'}>{available ? `${item.copiesAvailable} available` : 'All copies on loan'}</Badge></div>
              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink">{item.title}</h1>
              <p className="mt-1 text-base text-muted">by <span className="font-medium text-ink">{item.author}</span></p>
              <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                <div className="flex items-center gap-2 text-muted"><Info size={15} /> ISBN <span className="font-medium text-ink">{item.isbn}</span></div>
                <div className="flex items-center gap-2 text-muted"><CalendarDays size={15} /> Published <span className="font-medium text-ink">{item.publishedYear || 'Unknown'}</span></div>
                <div className="flex items-center gap-2 text-muted"><MapPin size={15} /> Shelf <span className="font-medium text-ink">{item.shelf}</span></div>
                <div className="flex items-center gap-2 text-muted"><BookMarked size={15} /> Publisher <span className="font-medium text-ink">{item.publisher || 'Not recorded'}</span></div>
              </div>
            </div>
          </div>
          <div className="border-t border-line px-6 py-5">
            <h2 className="font-display text-lg font-semibold text-ink">About this book</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{item.description || 'No description has been added for this title yet.'}</p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-6">
            <h2 className="font-display text-lg font-semibold text-ink">{staff ? 'Issue this book' : 'Borrow this book'}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {staff
                ? 'Select an active member to issue this copy to. The loan, due date and notification are recorded against that member.'
                : "Loans are due back within the library's current loan period. You can renew an active loan from the Loans page."}
            </p>
            <div className="my-5 grid grid-cols-2 gap-3 border-y border-line py-4 text-center">
              <div><p className="font-display text-2xl font-semibold text-ink">{item.copiesTotal}</p><p className="text-xs text-muted">Total copies</p></div>
              <div><p className="font-display text-2xl font-semibold text-emerald-700 dark:text-emerald-300">{item.copiesAvailable}</p><p className="text-xs text-muted">Available now</p></div>
            </div>
            {staff && (
              <div className="mb-4">
                <Select id="borrowMember" label="Issue to member" value={borrowFor} onChange={(event) => setBorrowFor(event.target.value)} disabled={!available || members.loading}>
                  <option value="">{members.loading ? 'Loading members…' : 'Select an active member…'}</option>
                  {memberList.map((member) => <option key={member._id} value={member._id}>{member.name} — {member.email}</option>)}
                </Select>
                {members.error && <div className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">Could not load members: {members.error.message} <button type="button" className="font-semibold underline" onClick={members.refresh}>Retry</button></div>}
                {!members.loading && !members.error && memberList.length === 0 && <p className="mt-2 text-xs text-muted">No active member accounts are available.</p>}
              </div>
            )}
            <Button className="w-full" onClick={borrow} loading={busy} disabled={!available || (staff && (!borrowFor || members.loading))}>
              <Plus size={16} /> {available ? (staff ? 'Issue to selected member' : 'Borrow this book') : 'No copies available'}
            </Button>
            {!available && <p className="mt-3 text-center text-xs text-muted">Check back when a copy is returned.</p>}
          </div>

          <div className="card p-6">
            <h2 className="font-display text-lg font-semibold text-ink">Catalog record</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted">Added</dt><dd className="text-ink">{formatDate(item.createdAt)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Times borrowed</dt><dd className="text-ink">{payload.stats.totalLoans}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Currently on loan</dt><dd className="text-ink">{payload.stats.activeLoans}</dd></div>
              {item.addedBy && <div className="flex justify-between gap-4"><dt className="text-muted">Added by</dt><dd className="text-ink">{item.addedBy.name}</dd></div>}
            </dl>
          </div>
        </div>
      </div>

      {staff && (
        <div className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line px-5 py-4"><ClipboardList size={17} className="text-brand-700 dark:text-brand-300" /><h2 className="font-display text-lg font-semibold text-ink">Recent loan history</h2></div>
          {history.loading ? <LoadingState label="Loading loan history…" rows={3} /> : history.error ? <ErrorState message={history.error.message} onRetry={history.refresh} /> : loanHistory.length ? (
            <div className="table-wrap"><table className="table"><thead><tr><th className="th">Member</th><th className="th">Borrowed</th><th className="th">Status</th><th className="th">Fine</th></tr></thead><tbody>
              {loanHistory.map((loan) => <tr key={loan._id} className="tr-hover"><td className="td">{loan.user?.name || loan.userName}</td><td className="td text-muted">{formatDate(loan.issuedAt)}</td><td className="td"><Badge tone={loan.effectiveStatus}>{loan.effectiveStatus}</Badge></td><td className="td">{loan.fineAmount}</td></tr>)}
            </tbody></table></div>
          ) : <p className="px-5 py-8 text-center text-sm text-muted">This book has not been borrowed yet.</p>}
        </div>
      )}

      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={remove} title="Delete this book?" message={`"${item.title}" will be removed. Active loans prevent deletion, and historical loan records remain intact.`} confirmLabel="Delete book" loading={busy} />
    </div>
  );
}
