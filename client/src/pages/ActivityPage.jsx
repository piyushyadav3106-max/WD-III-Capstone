import { useState } from 'react';
import { Activity as ActivityIcon } from 'lucide-react';
import { activityService } from '../services/index.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDebounce } from '../hooks/useDebounce.js';
import SearchInput from '../components/ui/SearchInput.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';
import { formatDateTime } from '../utils/format.js';

export default function ActivityPage() {
  const [query, setQuery] = useState('');
  const [entity, setEntity] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(query, 300);
  const activities = useFetch(() => activityService.list({ q: debounced, entity, page, limit: 15 }), [debounced, entity, page]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div><h1 className="page-title">Activity log</h1><p className="mt-1 text-sm text-muted">An audit trail of catalog changes, loans and account actions.</p></div>
      <div className="card overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 md:grid-cols-2">
          <SearchInput value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="Search activity descriptions…" />
          <select className="input" value={entity} onChange={(event) => { setEntity(event.target.value); setPage(1); }} aria-label="Filter by entity">
            <option value="">All areas</option><option value="Book">Books</option><option value="Loan">Loans</option><option value="User">Accounts</option><option value="Category">Categories</option><option value="SystemSetting">Settings</option>
          </select>
        </div>
        {activities.loading ? <LoadingState label="Loading activity…" rows={7} /> : activities.error ? <ErrorState message={activities.error.message} onRetry={activities.refresh} /> : activities.data?.data?.activities.length === 0 ? (
          <EmptyState icon={ActivityIcon} title="No activity recorded" description="Actions performed in the library will appear here." />
        ) : (
          <>
            <div className="table-wrap"><table className="table"><thead><tr><th className="th">Action</th><th className="th">Description</th><th className="th">Performed by</th><th className="th">When</th></tr></thead><tbody>
              {activities.data.data.activities.map((item) => (
                <tr key={item._id} className="tr-hover"><td className="td"><span className="rounded-md bg-soft px-2 py-1 text-xs font-semibold text-ink">{item.action}</span></td><td className="td text-muted">{item.description}</td><td className="td text-ink">{item.actorName}</td><td className="td text-muted">{formatDateTime(item.createdAt)}</td></tr>
              ))}
            </tbody></table></div>
            <Pagination meta={activities.data.meta} page={page} onPage={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
