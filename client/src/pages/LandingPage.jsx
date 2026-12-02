import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, ClipboardList, Library, ShieldCheck, Sparkles, Users,
} from 'lucide-react';
import Logo from '../components/layout/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { catalogService } from '../services/index.js';
import { useFetch } from '../hooks/useFetch.js';

export default function LandingPage() {
  const { data, loading, error, refresh } = useFetch(() => catalogService.highlights(), []);
  const library = data?.data?.library;
  const stats = data?.data?.stats;
  const featured = data?.data?.featuredBooks || [];

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/login" className="btn-secondary hidden sm:inline-flex">Sign in</Link>
            <Link to="/register" className="btn-primary">Join the library</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-line">
          <div className="pointer-events-none absolute -right-32 -top-40 h-96 w-96 rounded-full bg-brand-500/10 blur-3xl" />
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
            <div className="animate-fade-in">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-600/20 bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-800 dark:text-brand-300">
                <Sparkles size={13} /> A library that works as hard as its readers
              </span>
              <h1 className="mt-6 font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl lg:text-6xl">
                {library?.name || 'Your library, well organised.'}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                {library?.description || 'Browse the collection, borrow books and keep track of every loan — all in one place.'}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register" className="btn-primary px-5 py-3">Create your account <ArrowRight size={16} /></Link>
                <Link to="/login" className="btn-secondary px-5 py-3">I already have an account</Link>
              </div>
              {loading && <p className="mt-8 text-sm text-muted">Loading live library information…</p>}
              {error && <button type="button" onClick={refresh} className="mt-8 block text-sm text-rose-600 hover:underline">Could not load library information. Retry.</button>}
              {stats && (
                <dl className="mt-12 grid max-w-lg grid-cols-2 gap-6 border-t border-line pt-6 sm:grid-cols-4">
                  {[
                    ['Titles', stats.titles], ['Copies', stats.copies], ['Categories', stats.categories], ['Readers', stats.members],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
                      <dd className="mt-1 font-display text-2xl font-semibold text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            <div className="relative animate-fade-in [animation-delay:120ms]">
              <div className="card overflow-hidden">
                <div className="border-b border-line px-5 py-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Recently added to the shelves</p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-ink">From the catalog</h2>
                </div>
                {featured.length === 0 ? (
                  <p className="px-5 py-12 text-center text-sm text-muted">No featured books are available yet.</p>
                ) : featured.map((book) => (
                  <div key={book._id} className="flex items-center gap-4 border-b border-line/70 px-5 py-4 last:border-0">
                    <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-sm text-xs font-bold text-white shadow-sm" style={{ backgroundColor: book.coverColor || '#0f766e' }}>
                      {book.title.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{book.title}</p>
                      <p className="truncate text-xs text-muted">{book.author} · {book.category?.name}</p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-emerald-700 dark:text-emerald-300">{book.copiesAvailable} available</span>
                  </div>
                ))}
                <Link to="/login" className="flex items-center justify-center gap-1 border-t border-line px-5 py-3 text-xs font-semibold text-brand-700 hover:bg-soft dark:text-brand-300">
                  Sign in to explore the full catalog <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Everything a modern library needs</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">Built around the real work of librarians and the everyday needs of readers.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BookOpen, title: 'Living catalog', body: 'Search, filter and organise titles, copies and shelf locations.' },
              { icon: ClipboardList, title: 'Loan management', body: 'Borrow, renew and return books with due dates and overdue fines.' },
              { icon: Users, title: 'Roles that fit', body: 'Members, librarians and administrators see exactly what they need.' },
              { icon: ShieldCheck, title: 'Secure by design', body: 'Hashed passwords, JWT sessions and server-side permission checks.' },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="card p-5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500/10 text-brand-700 dark:text-brand-300"><Icon size={19} /></span>
                <h3 className="mt-4 font-display text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-line bg-soft/60">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-3">
              <Library size={22} className="text-brand-700 dark:text-brand-300" />
              <div>
                <p className="font-display text-lg font-semibold text-ink">Ready to start reading?</p>
                <p className="text-sm text-muted">{library?.address || 'Visit your local library or join online.'}</p>
              </div>
            </div>
            <Link to="/register" className="btn-primary">Create a free account <ArrowRight size={15} /></Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} LibraTrack. Built for readers and librarians.</p>
          <p>{[library?.phone, library?.email].filter(Boolean).join(' · ') || 'Contact your library administrator'}</p>
        </div>
      </footer>
    </div>
  );
}
