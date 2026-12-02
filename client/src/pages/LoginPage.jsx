import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import Logo from '../components/layout/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import Button from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { validateLogin } from '../utils/validation.js';

const demos = [
  { label: 'Administrator', email: 'admin@libratrack.demo', password: 'Admin@12345' },
  { label: 'Librarian', email: 'librarian@libratrack.demo', password: 'Librarian@12345' },
  { label: 'Member', email: 'member@libratrack.demo', password: 'Member@12345' },
];

export default function LoginPage() {
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validateLogin(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      navigate(location.state?.from || '/app/dashboard', { replace: true });
    } catch (error) {
      setErrors({ form: error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-surface">
      <div className="flex w-full flex-col px-5 py-6 sm:px-10 lg:w-[55%] lg:px-16">
        <div className="flex items-center justify-between"><Logo /><ThemeToggle /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700 dark:text-brand-300">Welcome back</p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-ink">Sign in to your library</h1>
          <p className="mt-2 text-sm text-muted">Manage your books, loans and reading activity in one place.</p>

          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            {errors.form && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{errors.form}</p>}
            <div className="relative">
              <Mail size={16} className="pointer-events-none absolute left-3 top-[38px] text-muted" />
              <Input id="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={update('email')} error={errors.email} className="[&_input]:pl-9" />
            </div>
            <div className="relative">
              <LockKeyhole size={16} className="pointer-events-none absolute left-3 top-[38px] text-muted" />
              <Input id="password" label="Password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={values.password} onChange={update('password')} error={errors.password} className="[&_input]:pl-9" />
              <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-[38px] text-muted hover:text-ink" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <Button type="submit" loading={busy} className="w-full py-2.5">Sign in <ArrowRight size={16} /></Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">New to the library? <Link to="/register" className="link">Create an account</Link></p>

          {import.meta.env.DEV && (
            <div className="mt-8 rounded-xl border border-line bg-soft/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Demo accounts for evaluation</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {demos.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    onClick={() => { setValues({ email: demo.email, password: demo.password }); setErrors({}); }}
                    className="rounded-lg border border-line bg-panel px-3 py-2 text-left text-xs transition hover:border-brand-500 hover:shadow-sm"
                  >
                    <span className="block font-semibold text-ink">{demo.label}</span>
                    <span className="mt-0.5 block break-all text-muted">{demo.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <p className="text-xs text-muted">© {new Date().getFullYear()} LibraTrack</p>
      </div>

      <div className="relative hidden flex-1 overflow-hidden bg-brand-900 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(45,212,191,0.22),transparent_55%)]" />
        <div className="relative flex h-full flex-col justify-center px-14 text-white">
          <p className="font-display text-3xl leading-snug">“A library is not a luxury but one of the necessities of life.”</p>
          <p className="mt-5 text-sm text-brand-200">Henry Ward Beecher</p>
          <div className="mt-14 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 text-sm text-brand-100">
            <div><p className="font-display text-2xl text-white">01</p><p className="mt-1">Borrow from any shelf</p></div>
            <div><p className="font-display text-2xl text-white">02</p><p className="mt-1">Never miss a due date</p></div>
          </div>
        </div>
      </div>
    </div>
  );
}
