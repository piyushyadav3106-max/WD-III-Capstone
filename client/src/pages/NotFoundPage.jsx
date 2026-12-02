import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import Logo from '../components/layout/Logo.jsx';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-5 text-center">
      <div className="mb-8"><Logo /></div>
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-soft text-brand-700 dark:text-brand-300"><Compass size={30} /></span>
      <p className="mt-6 font-display text-5xl font-semibold text-ink">404</p>
      <h1 className="mt-2 font-display text-xl font-semibold text-ink">This page is not on the shelf</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">The page you requested does not exist or has been moved.</p>
      <Link to="/" className="btn-primary mt-6">Back to the library</Link>
    </div>
  );
}
