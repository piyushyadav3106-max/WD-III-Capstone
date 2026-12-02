import { Link } from 'react-router-dom';
import { BookOpenCheck } from 'lucide-react';

export default function Logo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white shadow-sm"><BookOpenCheck size={20} /></span>
      {!compact && <span className="font-display text-xl font-semibold tracking-tight text-ink">Libra<span className="text-brand-700 dark:text-brand-400">Track</span></span>}
    </Link>
  );
}
