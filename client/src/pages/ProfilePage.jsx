import { useEffect, useState } from 'react';
import { KeyRound, LockKeyhole, UserRound } from 'lucide-react';
import { userService } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Field.jsx';
import { formatDate } from '../utils/format.js';
import { validatePasswordChange, validateProfile } from '../utils/validation.js';

export default function ProfilePage() {
  const { user, updateUser, setTokenOnly } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [profileBusy, setProfileBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);

  useEffect(() => {
    if (user) setProfile({ name: user.name || '', phone: user.phone || '' });
  }, [user]);

  const saveProfile = async (event) => {
    event.preventDefault();
    const found = validateProfile(profile);
    setProfileErrors(found);
    if (Object.keys(found).length) return;
    setProfileBusy(true);
    try {
      const response = await userService.updateMe(profile);
      updateUser(response.data.user);
      toast.success('Profile saved');
    } catch (error) {
      setProfileErrors(Object.fromEntries((error.errors || []).map((item) => [item.field, item.message])));
      toast.error(error.message);
    } finally { setProfileBusy(false); }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    const found = validatePasswordChange(passwords);
    setPasswordErrors(found);
    if (Object.keys(found).length) return;
    setPasswordBusy(true);
    try {
      const response = await userService.changePassword(passwords);
      setTokenOnly(response.data.token);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed. Your new session is active.');
    } catch (error) {
      setPasswordErrors({
        ...Object.fromEntries((error.errors || []).map((item) => [item.field, item.message])),
        ...((error.errors || []).length ? {} : { currentPassword: error.message }),
      });
      toast.error(error.message);
    } finally { setPasswordBusy(false); }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-fade-in">
      <div><h1 className="page-title">My profile</h1><p className="mt-1 text-sm text-muted">Manage your personal details and account security.</p></div>

      <div className="card flex flex-wrap items-center gap-5 p-6">
        <Avatar name={user?.name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-xl font-semibold text-ink">{user?.name}</h2><Badge tone={user?.role}>{user?.role}</Badge></div>
          <p className="mt-1 text-sm text-muted">{user?.email}</p>
          <p className="mt-1 text-xs text-muted">Member since {formatDate(user?.createdAt)} · Last sign-in {formatDate(user?.lastLoginAt)}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={saveProfile} noValidate className="card space-y-4 p-6">
          <div className="flex items-center gap-2 border-b border-line pb-4"><UserRound size={18} className="text-brand-700 dark:text-brand-300" /><h2 className="font-display text-lg font-semibold text-ink">Personal details</h2></div>
          <Input id="profileName" label="Full name" value={profile.name} onChange={(event) => { setProfile({ ...profile, name: event.target.value }); setProfileErrors({}); }} error={profileErrors.name} />
          <Input id="profileEmail" label="Email address" value={user?.email || ''} disabled hint="Email changes require administrator approval." />
          <Input id="profilePhone" label="Phone number" value={profile.phone} onChange={(event) => { setProfile({ ...profile, phone: event.target.value }); setProfileErrors({}); }} error={profileErrors.phone} placeholder="Optional" />
          <div className="pt-2"><Button type="submit" loading={profileBusy}>Save changes</Button></div>
        </form>

        <form onSubmit={savePassword} noValidate className="card space-y-4 p-6">
          <div className="flex items-center gap-2 border-b border-line pb-4"><KeyRound size={18} className="text-brand-700 dark:text-brand-300" /><h2 className="font-display text-lg font-semibold text-ink">Change password</h2></div>
          <Input id="currentPassword" label="Current password" type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(event) => { setPasswords({ ...passwords, currentPassword: event.target.value }); setPasswordErrors({}); }} error={passwordErrors.currentPassword} />
          <Input id="newPassword" label="New password" type="password" autoComplete="new-password" value={passwords.newPassword} onChange={(event) => { setPasswords({ ...passwords, newPassword: event.target.value }); setPasswordErrors({}); }} error={passwordErrors.newPassword} hint="At least 8 characters with a letter and a number." />
          <Input id="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" value={passwords.confirmPassword} onChange={(event) => { setPasswords({ ...passwords, confirmPassword: event.target.value }); setPasswordErrors({}); }} error={passwordErrors.confirmPassword} />
          <div className="flex flex-wrap items-center gap-3 pt-2"><Button type="submit" loading={passwordBusy}><LockKeyhole size={15} /> Update password</Button><span className="text-xs text-muted">Other active sessions will be signed out.</span></div>
        </form>
      </div>
    </div>
  );
}
