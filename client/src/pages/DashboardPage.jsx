import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, BookMarked, BookOpen, BookText, CalendarClock, ClipboardList,
  Clock3, LibraryBig, Plus, TrendingUp, Users, Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { dashboardService } from '../services/index.js';
import StatCard from '../components/ui/StatCard.jsx';
import Badge from '../components/ui/Badge.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';
import { formatCurrency, formatDate, initials, truncate } from '../utils/format.js';

function SectionTitle({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function TrendChart({ points }) {
  const max = Math.max(1, ...points.map((point) => point.count));
  return (
    <div className="flex h-44 items-end gap-2 px-5 pb-4 pt-6">
      {points.map((point) => (
        <div key={point.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
          <span className="text-[10px] font-semibold text-muted opacity-0 transition group-hover:opacity-100">{point.count}</span>
          <div
            className="w-full max-w-10 rounded-t-md bg-brand-600/80 transition-all duration-300 group-hover:bg-brand-500 dark:bg-brand-500/70"
            style={{ height: `${Math.max(4, (point.count / max) * 100)}%` }}
            title={`${point.count} book${point.count === 1 ? '' : 's'} borrowed`}
          />
          <span className="text-[10px] text-muted">{new Date(`${point.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}</span>
        </div>
      ))}
    </div>
  );
}

function Distribution({ items }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  if (!items.length) return <p className="px-5 py-10 text-center text-sm text-muted">No categories have been added yet.</p>;
  return (
    <div className="space-y-3 px-5 py-5">
      {items.map((item) => (
        <div key={item.name}>
          <div className="mb-1 flex items-center justify-between text-xs"><span className="font-medium text-ink">{item.name}</span><span className="text-muted">{item.count}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-brand-600" style={{ width: `${(item.count / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

function LoanRows({ loans, staff }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th className="th">{staff ? 'Member' : 'Book'}</th><th className="th">Borrowed</th><th className="th">Due date</th><th className="th">Status</th></tr></thead>
        <tbody>
          {loans.map((loan) => (
            <tr key={loan._id} className="tr-hover">
              <td className="td">
                <p className="font-medium text-ink">{staff ? loan.user?.name : loan.book?.title || loan.bookTitle}</p>
                <p className="text-xs text-muted">{staff ? loan.book?.title || loan.bookTitle : loan.book?.author || ''}</p>
              </td>
              <td className="td text-muted">{formatDate(loan.issuedAt)}</td>
              <td className="td text-muted">{formatDate(loan.dueDate)}</td>
              <td className="td"><Badge tone={loan.effectiveStatus || loan.status}>{loan.effectiveStatus || loan.status}</Badge></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DashboardPage() {
  const { user, can } = useAuth();
  const { data, loading, error, refresh } = useFetch(() => dashboardService.get(), []);
  const payload = data?.data;
  const staff = payload?.role !== 'member';

  if (loading) return <LoadingState label="Preparing your dashboard…" rows={7} />;
  if (error) return <ErrorState message={error.message} onRetry={refresh} />;
  if (!payload) return null;

  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700 dark:text-brand-300">{formatDate(Date.now(), { weekday: 'long' })}</p>
          <h1 className="page-title mt-1">{greeting}, {firstName}</h1>
          <p className="mt-1 text-sm text-muted">{staff ? 'Here is what is happening across your library today.' : 'Here is a snapshot of your reading activity.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/app/books" className="btn-secondary"><BookOpen size={16} /> Browse catalog</Link>
          <Link to="/app/loans" className="btn-secondary"><ClipboardList size={16} /> {staff ? 'Loan management' : 'My loans'}</Link>
          {can('admin', 'librarian') && <Link to="/app/books/new" className="btn-primary"><Plus size={16} /> Add a book</Link>}
        </div>
      </div>

      {staff ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Catalog titles" value={payload.stats.totalTitles} hint={`${payload.stats.totalCopies} copies in stock`} icon={LibraryBig} tone="brand" />
            <StatCard label="Available copies" value={payload.stats.availableCopies} hint={`${payload.stats.categories} categories`} icon={BookOpen} tone="emerald" />
            <StatCard label="Active loans" value={payload.stats.activeLoans} hint={`${payload.stats.overdueLoans} overdue`} icon={ClipboardList} tone="sky" />
            <StatCard label="Members & fines" value={payload.stats.totalMembers} hint={`${formatCurrency(payload.stats.totalFines)} in fines recorded`} icon={Users} tone="violet" />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <div className="card overflow-hidden">
              <SectionTitle title="Borrowing activity" subtitle="Books borrowed over the last 7 days" action={<span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"><TrendingUp size={14} /> Live from loans</span>} />
              <TrendChart points={payload.borrowTrend} />
            </div>
            <div className="card overflow-hidden">
              <SectionTitle title="Collection by category" subtitle="Title distribution in the catalog" />
              <Distribution items={payload.categoryStats} />
            </div>
          </div>

          <div className="card overflow-hidden">
            <SectionTitle title="Recent loans" subtitle="Newest borrowing records" action={<Link to="/app/loans" className="link text-xs">View all <ArrowRight size={13} className="inline" /></Link>} />
            {payload.recentLoans.length ? <LoanRows loans={payload.recentLoans} staff /> : <EmptyState title="No loans yet" description="Borrowing records will appear here as members borrow books." />}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card overflow-hidden">
              <SectionTitle title="Due back soon" subtitle="Active loans due within 3 days" />
              {payload.dueSoon.length ? (
                <ul className="divide-y divide-line/70">
                  {payload.dueSoon.map((loan) => (
                    <li key={loan._id} className="flex items-center gap-3 px-5 py-3">
                      <Avatar name={loan.user?.name || ''} size="sm" />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{loan.book?.title || loan.bookTitle}</p><p className="text-xs text-muted">{loan.user?.name}</p></div>
                      <span className="shrink-0 text-xs font-semibold text-amber-700 dark:text-amber-300">{formatDate(loan.dueDate)}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-5 py-10 text-center text-sm text-muted">Nothing is due in the next three days.</p>}
            </div>
            <div className="card overflow-hidden">
              <SectionTitle title="Recent activity" subtitle="Latest recorded actions" action={<Link to="/app/activity" className="link text-xs">Full log</Link>} />
              {payload.recentActivity.length ? (
                <ul className="divide-y divide-line/70">
                  {payload.recentActivity.map((item) => (
                    <li key={item._id} className="flex items-start gap-3 px-5 py-3">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                      <div className="min-w-0 flex-1"><p className="text-sm text-ink">{item.description}</p><p className="text-xs text-muted">{item.actorName} · {formatDate(item.createdAt)}</p></div>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-5 py-10 text-center text-sm text-muted">No activity recorded yet.</p>}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Books on loan" value={payload.stats.activeLoans} hint={`Limit ${payload.stats.borrowLimit}`} icon={BookMarked} tone="brand" />
            <StatCard label="Overdue" value={payload.stats.overdueLoans} hint="Please return these soon" icon={AlertTriangle} tone="rose" />
            <StatCard label="Books returned" value={payload.stats.returnedLoans} hint="Lifetime total" icon={BookText} tone="emerald" />
            <StatCard label="Fines recorded" value={formatCurrency(payload.stats.totalFines)} hint={`${formatCurrency(payload.settings.finePerDay)} per overdue day`} icon={Wallet} tone="amber" />
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-brand-600/20 bg-brand-500/5 px-5 py-4">
            <CalendarClock size={20} className="shrink-0 text-brand-700 dark:text-brand-300" />
            <p className="text-sm text-ink">
              Your loan period is <strong>{payload.settings.loanPeriodDays} days</strong>.{' '}
              {payload.settings.maxRenewals > 0
                ? `Renew an active loan up to ${payload.settings.maxRenewals} time${payload.settings.maxRenewals === 1 ? '' : 's'} if you need more time.`
                : 'Renewals are currently disabled by your library.'}
            </p>
            <Link to="/app/loans" className="btn-ghost ml-auto hidden text-xs sm:inline-flex">See my loans <ArrowRight size={14} /></Link>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
            <div className="card overflow-hidden">
              <SectionTitle title="My recent loans" subtitle="Your latest borrowing activity" action={<Link to="/app/loans" className="link text-xs">View all</Link>} />
              {payload.recentLoans.length ? <LoanRows loans={payload.recentLoans} /> : <EmptyState title="No loans yet" description="Borrow a book from the catalog to see it here." action={<Link to="/app/books" className="btn-primary">Browse books</Link>} />}
            </div>
            <div className="space-y-5">
              <div className="card overflow-hidden">
                <SectionTitle title="Due back soon" subtitle="Within the next 3 days" />
                {payload.dueSoon.length ? (
                  <ul className="divide-y divide-line/70">
                    {payload.dueSoon.map((loan) => (
                      <li key={loan._id} className="flex items-center gap-3 px-5 py-3">
                        <Clock3 size={16} className="shrink-0 text-amber-600" />
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{loan.book?.title || loan.bookTitle}</p><p className="text-xs text-muted">Due {formatDate(loan.dueDate)}</p></div>
                      </li>
                    ))}
                  </ul>
                ) : <p className="px-5 py-8 text-center text-sm text-muted">No books are due soon.</p>}
              </div>
              <div className="card overflow-hidden">
                <SectionTitle title="Recommended for you" subtitle="Recently added and available" />
                <ul className="divide-y divide-line/70">
                  {payload.recommendations.map((book) => (
                    <li key={book._id} className="flex items-center gap-3 px-5 py-3">
                      <span className="flex h-9 w-8 shrink-0 items-center justify-center rounded text-[10px] font-bold text-white" style={{ backgroundColor: book.coverColor || '#0f766e' }}>{initials(book.title)}</span>
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{book.title}</p><p className="text-xs text-muted">{book.author}</p></div>
                      <Link to={`/app/books/${book._id}`} className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">View</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </>
      )}

      {payload.unreadNotifications > 0 && (
        <p className="text-xs text-muted"><Button variant="ghost" size="sm" className="px-1" onClick={refresh}>Refresh</Button> · {truncate(`${payload.unreadNotifications} unread notification(s)`, 60)}</p>
      )}
    </div>
  );
}
