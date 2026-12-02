import { useEffect, useState } from 'react';
import { BookOpen, Info, Monitor, Moon, Sun, Wallet } from 'lucide-react';
import { settingsService } from '../services/index.js';
import { useFetch } from '../hooks/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import { Input, Textarea } from '../components/ui/Field.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import { formatCurrency } from '../utils/format.js';
import { validateSettings } from '../utils/validation.js';

export default function SettingsPage() {
  const { isAdmin, user } = useAuth();
  const { mode, setMode } = useTheme();
  const toast = useToast();
  const settings = useFetch(() => settingsService.get(), []);
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const data = settings.data?.data?.settings;
    if (data) setValues(data);
  }, [settings.data]);

  const save = async (event) => {
    event.preventDefault();
    const validationErrors = validateSettings(values || {});
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      toast.error('Please correct the highlighted fields');
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const response = await settingsService.update({
        ...values,
        loanPeriodDays: Number(values.loanPeriodDays),
        maxBooksPerMember: Number(values.maxBooksPerMember),
        finePerDay: Number(values.finePerDay),
        maxRenewals: Number(values.maxRenewals),
      });
      setValues(response.data.settings);
      toast.success('Library settings saved');
      settings.refresh();
    } catch (error) {
      setErrors(Object.fromEntries((error.errors || []).map((item) => [item.field, item.message])));
      toast.error(error.message);
    } finally { setBusy(false); }
  };

  const current = values || settings.data?.data?.settings || {};

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-fade-in">
      <div><h1 className="page-title">Settings</h1><p className="mt-1 text-sm text-muted">Library policies, account information and display preferences.</p></div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4"><div><h2 className="font-display text-lg font-semibold text-ink">Library information & policies</h2><p className="text-xs text-muted">These values control borrowing rules across the system.</p></div>{isAdmin && <Badge tone="admin">Editable</Badge>}</div>
          {settings.loading ? <LoadingState label="Loading settings…" rows={6} /> : settings.error ? <ErrorState message={settings.error.message} onRetry={settings.refresh} /> : (
            <form onSubmit={save} className="space-y-4 p-5">
              <Input id="libraryName" label="Library name" value={values?.libraryName || ''} error={errors.libraryName} disabled={!isAdmin} onChange={(event) => setValues({ ...values, libraryName: event.target.value })} />
              <Textarea id="libraryDescription" label="Description" value={values?.description || ''} error={errors.description} disabled={!isAdmin} onChange={(event) => setValues({ ...values, description: event.target.value })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input id="libraryEmail" label="Contact email" value={values?.email || ''} error={errors.email} disabled={!isAdmin} onChange={(event) => setValues({ ...values, email: event.target.value })} />
                <Input id="libraryPhone" label="Contact phone" value={values?.phone || ''} error={errors.phone} disabled={!isAdmin} onChange={(event) => setValues({ ...values, phone: event.target.value })} />
              </div>
              <Input id="libraryAddress" label="Address" value={values?.address || ''} error={errors.address} disabled={!isAdmin} onChange={(event) => setValues({ ...values, address: event.target.value })} />
              <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                <Input id="loanPeriod" label="Loan period (days)" type="number" min="1" max="90" value={values?.loanPeriodDays ?? ''} error={errors.loanPeriodDays} disabled={!isAdmin} onChange={(event) => setValues({ ...values, loanPeriodDays: event.target.value })} />
                <Input id="maxBooks" label="Max books per member" type="number" min="1" max="20" value={values?.maxBooksPerMember ?? ''} error={errors.maxBooksPerMember} disabled={!isAdmin} onChange={(event) => setValues({ ...values, maxBooksPerMember: event.target.value })} />
                <Input id="finePerDay" label="Fine per overdue day" type="number" min="0" max="100" step="0.25" value={values?.finePerDay ?? ''} error={errors.finePerDay} disabled={!isAdmin} onChange={(event) => setValues({ ...values, finePerDay: event.target.value })} />
                <Input id="maxRenewals" label="Maximum renewals" type="number" min="0" max="5" value={values?.maxRenewals ?? ''} error={errors.maxRenewals} disabled={!isAdmin} onChange={(event) => setValues({ ...values, maxRenewals: event.target.value })} />
              </div>
              {isAdmin && <div className="border-t border-line pt-4"><Button type="submit" loading={busy}>Save settings</Button></div>}
            </form>
          )}
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Appearance</h2>
            <p className="mt-1 text-sm text-muted">Your preference is stored on this device and follows you across pages.</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button type="button" onClick={() => setMode('light')} aria-pressed={mode === 'light'} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-semibold transition ${mode === 'light' ? 'border-brand-600 bg-brand-500/10 text-brand-700 dark:text-brand-300' : 'border-line text-muted hover:bg-soft'}`}><Sun size={16} /> Light</button>
              <button type="button" onClick={() => setMode('dark')} aria-pressed={mode === 'dark'} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-semibold transition ${mode === 'dark' ? 'border-brand-600 bg-brand-500/10 text-brand-700 dark:text-brand-300' : 'border-line text-muted hover:bg-soft'}`}><Moon size={16} /> Dark</button>
              <button type="button" onClick={() => setMode('system')} aria-pressed={mode === 'system'} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-semibold transition ${mode === 'system' ? 'border-brand-600 bg-brand-500/10 text-brand-700 dark:text-brand-300' : 'border-line text-muted hover:bg-soft'}`}><Monitor size={16} /> System</button>
            </div>
            <p className="mt-3 text-xs text-muted">System mode follows your device preference live and stores no override on this device.</p>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Your access</h2>
            <div className="mt-3 flex items-center gap-2"><Badge tone={user?.role}>{user?.role}</Badge><span className="text-sm text-muted">{user?.email}</span></div>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              {(isAdmin ? ['Manage members and roles', 'Edit catalog and categories', 'Manage loans and fines', 'Change library policies', 'Review the activity log']
                : user?.role === 'librarian' ? ['Manage catalog and categories', 'Issue and return books', 'View members and activity', 'Edit your own profile']
                  : ['Browse the catalog', 'Borrow and renew books', 'View your loans and notifications', 'Edit your own profile'])
                .map((item) => <li key={item} className="flex items-center gap-2"><BookOpen size={14} className="text-brand-600" />{item}</li>)}
            </ul>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Policy summary</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3"><dt className="flex items-center gap-2 text-muted"><BookOpen size={15} /> Loan period</dt><dd className="font-semibold text-ink">{current.loanPeriodDays ?? '—'} days</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="flex items-center gap-2 text-muted"><Wallet size={15} /> Late fine</dt><dd className="font-semibold text-ink">{formatCurrency(current.finePerDay ?? 0)} / day</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-muted">Borrowing limit</dt><dd className="font-semibold text-ink">{current.maxBooksPerMember ?? '—'} books</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-muted">Renewals allowed</dt><dd className="font-semibold text-ink">{current.maxRenewals ?? '—'}</dd></div>
            </dl>
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-soft p-3 text-xs text-muted"><Info size={14} className="mt-0.5 shrink-0" />Changing a policy affects newly created and renewed loans. Existing due dates are preserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
