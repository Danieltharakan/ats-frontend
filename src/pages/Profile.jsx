import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../api';
import { Alert, FieldError, PageHead } from '../components/ui';
import {
  COUNTRY_CODES,
  hasErrors,
  onlyDigits10,
  serverFieldErrors,
  splitPhone,
  validatePassword,
  validatePersonName,
  validatePhone,
} from '../utils/validation';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState({ name: '', countryCode: '+91', phone: '' });
  const [pErr, setPErr] = useState({});
  const [pMsg, setPMsg] = useState({ tone: 'green', text: '' });
  const [pBusy, setPBusy] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwErr, setPwErr] = useState({});
  const [pwMsg, setPwMsg] = useState({ tone: 'green', text: '' });
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    const sp = splitPhone(user.phone);
    setProfile({ name: user.name || '', countryCode: sp.countryCode, phone: sp.phone });
  }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault();
    const errs = {
      name: validatePersonName(profile.name),
      phone: validatePhone(profile.countryCode, profile.phone),
    };
    setPErr(errs);
    setPMsg({ tone: 'green', text: '' });
    if (hasErrors(errs)) return;
    setPBusy(true);
    try {
      const { data } = await api.put('/auth/profile', {
        name: profile.name.trim(),
        countryCode: profile.countryCode,
        phone: profile.phone,
      });
      updateUser(data);
      setPMsg({ tone: 'green', text: 'Profile updated successfully' });
    } catch (err) {
      const f = serverFieldErrors(err);
      if (Object.keys(f).length) setPErr(f);
      setPMsg({ tone: 'red', text: errMsg(err) });
    } finally {
      setPBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const errs = {
      currentPassword: !pw.currentPassword ? 'Current password is required' : '',
      newPassword:
        validatePassword(pw.newPassword, { label: 'New password' }) ||
        (pw.currentPassword && pw.currentPassword === pw.newPassword ? 'New password must be different from your current password' : ''),
      confirmPassword: !pw.confirmPassword
        ? 'Please confirm your new password'
        : pw.confirmPassword !== pw.newPassword
        ? 'Passwords do not match'
        : '',
    };
    setPwErr(errs);
    setPwMsg({ tone: 'green', text: '' });
    if (hasErrors(errs)) return;
    setPwBusy(true);
    try {
      await api.put('/auth/password', pw);
      setPw({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMsg({ tone: 'green', text: 'Password updated successfully' });
    } catch (err) {
      const f = serverFieldErrors(err);
      if (Object.keys(f).length) setPwErr(f);
      setPwMsg({ tone: 'red', text: errMsg(err) });
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <>
      <PageHead title="My profile" sub="Update your personal details and set a new password" />
      <div className="grid2" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={saveProfile} noValidate>
          <h3 style={{ marginBottom: '1rem' }}>Profile details</h3>
          <Alert tone={pMsg.tone}>{pMsg.text}</Alert>
          <div className="field">
            <label htmlFor="pf-name">Full name</label>
            <input
              id="pf-name"
              maxLength={80}
              value={profile.name}
              onChange={(e) => { setProfile({ ...profile, name: e.target.value }); if (pErr.name) setPErr({ ...pErr, name: '' }); }}
              onBlur={() => setPErr((prev) => ({ ...prev, name: validatePersonName(profile.name) }))}
              aria-invalid={!!pErr.name}
              placeholder="Your full name"
            />
            <FieldError>{pErr.name}</FieldError>
          </div>
          <div className="field">
            <label htmlFor="pf-phone">Mobile number (10 digits)</label>
            <div className="phone-group">
              <select
                aria-label="Country code"
                value={profile.countryCode}
                onChange={(e) => {
                  const cc = e.target.value;
                  setProfile((prev) => ({ ...prev, countryCode: cc }));
                  if (pErr.phone) setPErr((prev) => ({ ...prev, phone: validatePhone(cc, profile.phone) }));
                }}
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
              <input
                id="pf-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="9876543210"
                value={profile.phone}
                onChange={(e) => { setProfile((prev) => ({ ...prev, phone: onlyDigits10(e.target.value) })); if (pErr.phone) setPErr((prev) => ({ ...prev, phone: '' })); }}
                onBlur={() => setPErr((prev) => ({ ...prev, phone: validatePhone(profile.countryCode, profile.phone) }))}
                aria-invalid={!!pErr.phone}
              />
            </div>
            <FieldError>{pErr.phone}</FieldError>
          </div>
          <div className="field">
            <label>Email</label>
            <input value={user?.email || ''} disabled />
            <span className="field-hint">Contact admin to change your email address.</span>
          </div>
          <div className="grid2">
            <div className="field">
              <label>Role</label>
              <input value={user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : ''} disabled />
            </div>
            <div className="field">
              <label>Domain</label>
              <input value={user?.domain?.name || '—'} disabled />
            </div>
          </div>
          {user?.role === 'trainee' && (
            <div className="field">
              <label>Assigned trainer</label>
              <input value={user?.trainer?.name || '—'} disabled />
            </div>
          )}
          <button className="primary" disabled={pBusy}>{pBusy ? 'Saving…' : 'Save profile'}</button>
        </form>

        <form className="card" onSubmit={changePassword} noValidate>
          <h3 style={{ marginBottom: '1rem' }}>Set new password</h3>
          <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>
          <div className="field">
            <label htmlFor="pf-cur">Current password</label>
            <input
              id="pf-cur"
              type="password"
              autoComplete="current-password"
              value={pw.currentPassword}
              onChange={(e) => { setPw({ ...pw, currentPassword: e.target.value }); if (pwErr.currentPassword) setPwErr({ ...pwErr, currentPassword: '' }); }}
              aria-invalid={!!pwErr.currentPassword}
            />
            <FieldError>{pwErr.currentPassword}</FieldError>
          </div>
          <div className="field">
            <label htmlFor="pf-new">New password</label>
            <input
              id="pf-new"
              type="password"
              autoComplete="new-password"
              maxLength={64}
              placeholder="Minimum 6 characters"
              value={pw.newPassword}
              onChange={(e) => { setPw({ ...pw, newPassword: e.target.value }); if (pwErr.newPassword) setPwErr({ ...pwErr, newPassword: '' }); }}
              aria-invalid={!!pwErr.newPassword}
            />
            <FieldError>{pwErr.newPassword}</FieldError>
          </div>
          <div className="field">
            <label htmlFor="pf-confirm">Confirm new password</label>
            <input
              id="pf-confirm"
              type="password"
              autoComplete="new-password"
              maxLength={64}
              placeholder="Re-enter new password"
              value={pw.confirmPassword}
              onChange={(e) => { setPw({ ...pw, confirmPassword: e.target.value }); if (pwErr.confirmPassword) setPwErr({ ...pwErr, confirmPassword: '' }); }}
              aria-invalid={!!pwErr.confirmPassword}
            />
            <FieldError>{pwErr.confirmPassword}</FieldError>
          </div>
          <button className="primary" disabled={pwBusy}>{pwBusy ? 'Updating…' : 'Update password'}</button>
        </form>
      </div>
    </>
  );
}
