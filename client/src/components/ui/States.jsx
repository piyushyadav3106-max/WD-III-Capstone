import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import Button from './Button.jsx';

export function LoadingState({ label = 'Loading data…', rows = 5 }) {
  return (
    <div className="card p-6" aria-busy="true">
      <div className="mb-5 flex items-center gap-2 text-sm text-muted"><Loader2 size={16} className="animate-spin" />{label}</div>
      <div className="space-y-3">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="h-10 animate-pulse rounded-md bg-soft" style={{ animationDelay: `${index * 80}ms` }} />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description, action, icon: Icon = Inbox }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-soft text-muted"><Icon size={22} /></span>
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'We could not load this data.', onRetry }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400"><AlertTriangle size={22} /></span>
      <h3 className="font-display text-lg font-semibold text-ink">Something went wrong</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>
      {onRetry && <Button variant="secondary" className="mt-5" onClick={onRetry}><RefreshCw size={15} /> Try again</Button>}
    </div>
  );
}
