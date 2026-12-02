import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import Logo from '../components/layout/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import Button from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { validateRegister } from '../utils/validation.js';

export default function RegisterPage() {
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validateRegister(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const user = await register(values);
      toast.success(`Welcome, ${user.name.split(' ')[0]}! Your member account is ready.`);
      navigate('/app/dashboard', { replace: true });
    } catch (error) {
      setErrors({ form: error.message, ...Object.fromEntries((error.errors || []).map((item) => [item.field, item.message])) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="absolute left-5 top-5 flex items-center gap-3"><Logo /><ThemeToggle /></div>
      <div className="w-full max-w-lg animate-fade-in">
        <div className="card p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700 dark:text-brand-300">Membership</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Create your library account</h1>
          <p className="mt-2 text-sm text-muted">Members can browse the catalog, borrow books and follow their loans.</p>

          <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
            {errors.form && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{errors.form}</p>}
            <Input id="name" label="Full name" value={values.name} onChange={update('name')} error={errors.name} placeholder="Alex Taylor" autoComplete="name" />
            <Input id="email" label="Email address" type="email" value={values.email} onChange={update('email')} error={errors.email} placeholder="you@example.com" autoComplete="email" />
            <div className="relative">
              <Input id="password" label="Password" type={showPassword ? 'text' : 'password'} value={values.password} onChange={update('password')} error={errors.password} hint="At least 8 characters, including a letter and a number." autoComplete="new-password" />
              <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-[38px] text-muted hover:text-ink" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <Input id="confirmPassword" label="Confirm password" type={showPassword ? 'text' : 'password'} value={values.confirmPassword} onChange={update('confirmPassword')} error={errors.confirmPassword} autoComplete="new-password" />
            <Button type="submit" loading={busy} className="w-full py-2.5">Create account <ArrowRight size={16} /></Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted">Already a member? <Link to="/login" className="link">Sign in</Link></p>
        </div>
        <p className="mt-4 text-center text-xs text-muted">Librarian and administrator accounts are assigned by your library administrator.</p>
      </div>
    </div>
  );
}
