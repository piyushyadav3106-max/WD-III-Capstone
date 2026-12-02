import { Link } from 'react-router-dom';
import { ShieldX } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400"><ShieldX size={26} /></span>
      <h1 className="mt-5 font-display text-2xl font-semibold text-ink">Access restricted</h1>
      <p className="mt-2 max-w-md text-sm text-muted">Your account does not have permission to view this section. Contact an administrator if you believe this is a mistake.</p>
      <Link to="/app/dashboard" className="btn-primary mt-6">Return to overview</Link>
    </div>
  );
}
