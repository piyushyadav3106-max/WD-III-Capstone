import { useState } from 'react';
import { ClipboardList, RotateCcw, Undo2 } from 'lucide-react';
import { loanService } from '../services/index.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import SearchInput from '../components/ui/SearchInput.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';
import { formatCurrency, formatDate } from '../utils/format.js';

export default function LoansPage() {
  const { can } = useAuth();
  const toast = useToast();
  const staff = can('admin', 'librarian');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('issuedAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [returning, setReturning] = useState(null);
  const [busy, setBusy] = useState(false);
  const debouncedQuery = useDebounce(query, 300);

  const loans = useFetch(() => loanService.list({
    q: debouncedQuery, status, sortBy, order, page, limit: 12,
  }), [debouncedQuery, status, sortBy, order, page]);

  const changeQuery = (value) => { setQuery(value); setPage(1); };

  const doReturn = async () => {
    if (!returning) return;
    setBusy(true);
    try {
      const response = await loanService.return(returning._id);
      toast.success(response.data.loan.fineAmount > 0
        ? `Returned with a ${formatCurrency(response.data.loan.fineAmount)} fine`
        : 'Book returned successfully');
      setReturning(null);
      loans.refresh();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };

  const doRenew = async (loan) => {
    setBusy(true);
    try {
      const response = await loanService.renew(loan._id);
      toast.success(`Renewed until ${formatDate(response.data.loan.dueDate)}`);
      loans.refresh();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="page-title">{staff ? 'Loan management' : 'My loans'}</h1>
        <p className="mt-1 text-sm text-muted">{staff ? 'Track every borrowed book, return copies and manage overdue items.' : 'Follow your borrowed books, due dates and renewals.'}</p>
      </div>

      <div className="card overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 md:grid-cols-[1.6fr_1fr_1fr_auto]">
          <SearchInput value={query} onChange={changeQuery} placeholder={staff ? 'Search book or member…' : 'Search your books…'} />
          <select className="input" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter by loan status">
            <option value="">All statuses</option><option value="active">Active</option><option value="overdue">Overdue</option><option value="returned">Returned</option>
          </select>
          <select className="input" value={sortBy} onChange={(event) => { setSortBy(event.target.value); setPage(1); }} aria-label="Sort loans">
            <option value="issuedAt">Borrow date</option><option value="dueDate">Due date</option><option value="createdAt">Recently created</option>
          </select>
          <button type="button" className="btn-secondary justify-center" onClick={() => setOrder((value) => (value === 'asc' ? 'desc' : 'asc'))}>{order === 'asc' ? 'Oldest first' : 'Newest first'}</button>
        </div>

        {loans.loading ? <LoadingState label="Loading loans…" rows={6} /> : loans.error ? <ErrorState message={loans.error.message} onRetry={loans.refresh} /> : loans.data?.data?.loans.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No loans found" description={query || status ? 'Try changing your search or status filter.' : 'No borrowing records exist yet.'} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr>
                  {staff && <th className="th">Member</th>}
                  <th className="th">Book</th><th className="th">Borrowed</th><th className="th">Due</th><th className="th">Status</th><th className="th">Fine</th><th className="th text-right">Actions</th>
                </tr></thead>
                <tbody>
                  {loans.data.data.loans.map((loan) => (
                    <tr key={loan._id} className="tr-hover">
                      {staff && <td className="td"><p className="font-medium text-ink">{loan.user?.name || loan.userName}</p><p className="text-xs text-muted">{loan.user?.email || ''}</p></td>}
                      <td className="td"><p className="font-medium text-ink">{loan.book?.title || loan.bookTitle}</p><p className="text-xs text-muted">{loan.book?.isbn || ''}</p></td>
                      <td className="td text-muted">{formatDate(loan.issuedAt)}</td>
                      <td className="td"><span className={loan.isOverdue ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-muted'}>{formatDate(loan.dueDate)}</span>{loan.renewals > 0 && <p className="text-[10px] text-muted">Renewed {loan.renewals}×</p>}</td>
                      <td className="td"><Badge tone={loan.effectiveStatus}>{loan.effectiveStatus}{loan.isOverdue ? ` · ${loan.daysOverdue}d` : ''}</Badge></td>
                      <td className="td">{loan.fineAmount > 0 ? <span className="font-semibold text-rose-600 dark:text-rose-400">{formatCurrency(loan.fineAmount)}</span> : <span className="text-muted">—</span>}</td>
                      <td className="td">
                        <div className="flex justify-end gap-1">
                          {loan.status === 'active' && <>
                            {staff && <Button size="sm" variant="secondary" onClick={() => setReturning(loan)}><Undo2 size={14} /> Return</Button>}
                            <Button size="sm" variant="ghost" onClick={() => doRenew(loan)} disabled={busy || loan.isOverdue} title={loan.isOverdue ? 'Return this book before renewing' : 'Renew this loan'}><RotateCcw size={14} /> Renew</Button>
                          </>}
                          {loan.status === 'returned' && <span className="text-xs text-muted">{formatDate(loan.returnedAt)}</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={loans.data.meta} page={page} onPage={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(returning)}
        onClose={() => setReturning(null)}
        onConfirm={doReturn}
        title="Return this book?"
        message={returning?.isOverdue
          ? `"${returning.book?.title || returning.bookTitle}" is ${returning.daysOverdue} day(s) overdue. Returning now will record a fine.`
          : `Confirm that "${returning?.book?.title || returning?.bookTitle || ''}" has been returned to the library.`}
        confirmLabel="Confirm return"
        loading={busy}
        destructive={false}
      />
    </div>
  );
}
