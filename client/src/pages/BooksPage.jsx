import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { bookService, categoryService } from '../services/index.js';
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
import { formatDate } from '../utils/format.js';

export default function BooksPage() {
  const { can } = useAuth();
  const toast = useToast();
  const staff = can('admin', 'librarian');
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState('');
  const [availability, setAvailability] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    const next = searchParams.get('q') || '';
    if (next !== query) setQuery(next);
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const categories = useFetch(() => categoryService.list(), []);
  const books = useFetch(() => bookService.list({
    q: debouncedQuery, category, available: availability, sortBy, order, page, limit: 12,
  }), [debouncedQuery, category, availability, sortBy, order, page]);

  const changeQuery = (value) => {
    setQuery(value);
    setPage(1);
    setSearchParams(value ? { q: value } : {}, { replace: true });
  };

  const resetFilters = () => {
    changeQuery('');
    setCategory('');
    setAvailability('');
    setSortBy('createdAt');
    setOrder('desc');
    setPage(1);
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await bookService.remove(deleting._id);
      toast.success(`"${deleting.title}" was removed from the catalog`);
      setDeleting(null);
      books.refresh();
      categories.refresh();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Book catalog</h1>
          <p className="mt-1 text-sm text-muted">Search the collection and check availability in real time.</p>
        </div>
        {staff && <Link to="/app/books/new" className="btn-primary"><Plus size={16} /> Add book</Link>}
      </div>

      <div className="card overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <SearchInput value={query} onChange={changeQuery} placeholder="Search title, author or ISBN…" />
          <select className="input" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} aria-label="Filter by category">
            <option value="">All categories</option>
            {(categories.data?.data?.categories || []).map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </select>
          <select className="input" value={availability} onChange={(event) => { setAvailability(event.target.value); setPage(1); }} aria-label="Filter by availability">
            <option value="">Any availability</option><option value="true">Available</option><option value="false">On loan</option>
          </select>
          <div className="flex gap-2">
            <select className="input" value={sortBy} onChange={(event) => { setSortBy(event.target.value); setPage(1); }} aria-label="Sort books">
              <option value="createdAt">Recently added</option><option value="title">Title</option><option value="author">Author</option><option value="publishedYear">Publication year</option>
            </select>
            <button type="button" className="btn-secondary h-[38px] w-[38px] shrink-0 p-0" onClick={() => setOrder((value) => (value === 'asc' ? 'desc' : 'asc'))} title={`Sort ${order === 'asc' ? 'descending' : 'ascending'}`}>
              {order === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>
        {categories.error && <div className="flex items-center justify-between gap-3 border-b border-line bg-rose-500/5 px-4 py-2 text-xs text-rose-700 dark:text-rose-300"><span>Category filter could not be loaded: {categories.error.message}</span><button type="button" className="font-semibold underline" onClick={categories.refresh}>Retry</button></div>}

        {books.loading ? <LoadingState label="Loading books…" rows={6} /> : books.error ? <ErrorState message={books.error.message} onRetry={books.refresh} /> : books.data?.data?.books.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No books found"
            description={debouncedQuery || category || availability ? 'Try a different search or clear your filters.' : 'The catalog is empty. Add a book to get started.'}
            action={<div className="flex gap-2">{(debouncedQuery || category || availability) && <Button variant="secondary" onClick={resetFilters}>Clear filters</Button>}{staff && <Link to="/app/books/new" className="btn-primary">Add book</Link>}</div>}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th className="th">Book</th><th className="th">Category</th><th className="th">Copies</th><th className="th">Shelf</th><th className="th">Added</th><th className="th text-right">Actions</th></tr></thead>
                <tbody>
                  {books.data.data.books.map((book) => (
                    <tr key={book._id} className="tr-hover">
                      <td className="td">
                        <Link to={`/app/books/${book._id}`} className="flex items-center gap-3 group">
                          <span className="flex h-12 w-9 shrink-0 items-center justify-center rounded-sm text-[10px] font-bold text-white shadow-sm" style={{ backgroundColor: book.coverColor || '#0f766e' }}>{book.title.slice(0, 2).toUpperCase()}</span>
                          <span className="min-w-0"><span className="block font-semibold text-ink group-hover:text-brand-700 dark:group-hover:text-brand-300">{book.title}</span><span className="block text-xs text-muted">{book.author}{book.publishedYear ? ` · ${book.publishedYear}` : ''}</span></span>
                        </Link>
                      </td>
                      <td className="td"><Badge>{book.category?.name || 'Uncategorised'}</Badge></td>
                      <td className="td"><span className="font-semibold text-ink">{book.copiesAvailable}</span><span className="text-muted"> / {book.copiesTotal}</span></td>
                      <td className="td text-muted">{book.shelf}</td>
                      <td className="td text-muted">{formatDate(book.createdAt)}</td>
                      <td className="td">
                        <div className="flex justify-end gap-1">
                          <Link to={`/app/books/${book._id}`} className="btn-ghost h-8 w-8 p-0" title="View details" aria-label="View details"><Eye size={16} /></Link>
                          {staff && <>
                            <Link to={`/app/books/${book._id}/edit`} className="btn-ghost h-8 w-8 p-0" title="Edit book" aria-label="Edit book"><Pencil size={16} /></Link>
                            <button type="button" onClick={() => setDeleting(book)} className="btn-ghost h-8 w-8 p-0 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400" title="Delete book" aria-label="Delete book"><Trash2 size={16} /></button>
                          </>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={books.data.meta} page={page} onPage={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        title="Delete this book?"
        message={`"${deleting?.title || ''}" will be removed from the catalog. Past loan records are kept for history. This action cannot be undone.`}
        confirmLabel="Delete book"
        loading={busy}
      />
    </div>
  );
}
