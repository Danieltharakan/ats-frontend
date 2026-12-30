import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, FieldError, Loading, PageHead } from '../components/ui';
import { TIME_RE, hasErrors, serverFieldErrors, validatePassword } from '../utils/validation';

export default function Settings() {
  const { data, loading } = useFetch('/settings');
  const [s, setS] = useState(null);
  const [sErr, setSErr] = useState({});
  const [msg, setMsg] = useState({ tone: 'green', text: '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwErr, setPwErr] = useState({});
  const [pwMsg, setPwMsg] = useState({ tone: 'green', text: '' });
  useEffect(() => { if (data) setS(data); }, [data]);
  if (loading || !s) return <Loading />;

  const set = (k) => (e) => {
    setS({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
    if (sErr[k]) setSErr({ ...sErr, [k]: '' });
  };
  const save = async (e) => {
    e.preventDefault();
    const name = String(s.platformName || '').trim();
    const errs = {
      platformName: !name ? 'Platform name is required' : name.length < 2 ? 'Must be at least 2 characters' : name.length > 50 ? 'Must be 50 characters or fewer' : '',
      attendanceStartTime: !TIME_RE.test(s.attendanceStartTime || '') ? 'Enter a valid start time' : '',
      lateAfter: !TIME_RE.test(s.lateAfter || '') ? 'Enter a valid late cut-off time' : s.lateAfter < s.attendanceStartTime ? 'Must be on or after session start time' : '',
    };
    setSErr(errs);
    setMsg({ tone: 'green', text: '' });
    if (hasErrors(errs)) return;
    try { await api.put('/settings', { ...s, platformName: name }); setMsg({ tone: 'green', text: 'Settings saved' }); } catch (x) {
      const f = serverFieldErrors(x);
      if (Object.keys(f).length) setSErr(f);
      setMsg({ tone: 'red', text: errMsg(x) });
    }
  };
  const changePw = async (e) => {
    e.preventDefault();
    const errs = {
      currentPassword: !pw.currentPassword ? 'Current password is required' : '',
      newPassword: validatePassword(pw.newPassword, { label: 'New password' }) || (pw.currentPassword && pw.currentPassword === pw.newPassword ? 'New password must be different from current password' : ''),
    };
    setPwErr(errs);
    setPwMsg({ tone: 'green', text: '' });
    if (hasErrors(errs)) return;
    try { await api.put('/auth/password', pw); setPw({ currentPassword: '', newPassword: '' }); setPwMsg({ tone: 'green', text: 'Password updated' }); } catch (x) {
      const f = serverFieldErrors(x);
      if (Object.keys(f).length) setPwErr(f);
      setPwMsg({ tone: 'red', text: errMsg(x) });
    }
  };

  return (
    <>
      <PageHead title="System settings" sub="Platform configuration and what trainers are allowed to do" />
      <div className="grid2" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={save} noValidate>
          <h3 style={{ marginBottom: '1rem' }}>Platform</h3>
          <Alert tone={msg.tone}>{msg.text}</Alert>
          <div className="field">
            <label htmlFor="s-name">Platform name</label>
            <input id="s-name" maxLength={50} value={s.platformName} onChange={set('platformName')} aria-invalid={!!sErr.platformName} />
            <FieldError>{sErr.platformName}</FieldError>
          </div>
          <div className="grid2">
            <div className="field">
              <label htmlFor="s-start">Session starts</label>
              <input id="s-start" type="time" value={s.attendanceStartTime} onChange={set('attendanceStartTime')} aria-invalid={!!sErr.attendanceStartTime} />
              <FieldError>{sErr.attendanceStartTime}</FieldError>
            </div>
            <div className="field">
              <label htmlFor="s-late">Mark late after</label>
              <input id="s-late" type="time" value={s.lateAfter} onChange={set('lateAfter')} aria-invalid={!!sErr.lateAfter} />
              <FieldError>{sErr.lateAfter}</FieldError>
            </div>
          </div>
          <div className="field"><label className="check"><input type="checkbox" checked={s.allowResubmission} onChange={set('allowResubmission')} />Allow trainees to resubmit corrected work</label></div>
          <h3 style={{ margin: '1.2rem 0 .8rem' }}>Trainer permissions</h3>
          <div className="field"><label className="check"><input type="checkbox" checked={s.trainerCanAssignTasks} onChange={set('trainerCanAssignTasks')} />Trainers can assign tasks</label></div>
          <div className="field"><label className="check"><input type="checkbox" checked={s.trainerCanReviewTasks} onChange={set('trainerCanReviewTasks')} />Trainers can review and score submissions</label></div>
          <button className="primary">Save settings</button>
        </form>
        <form className="card" onSubmit={changePw} noValidate>
          <h3 style={{ marginBottom: '1rem' }}>Change your password</h3>
          <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>
          <div className="field">
            <label htmlFor="pw-cur">Current password</label>
            <input id="pw-cur" type="password" value={pw.currentPassword} onChange={(e) => { setPw({ ...pw, currentPassword: e.target.value }); if (pwErr.currentPassword) setPwErr({ ...pwErr, currentPassword: '' }); }} aria-invalid={!!pwErr.currentPassword} />
            <FieldError>{pwErr.currentPassword}</FieldError>
          </div>
          <div className="field">
            <label htmlFor="pw-new">New password</label>
            <input id="pw-new" type="password" maxLength={64} value={pw.newPassword} onChange={(e) => { setPw({ ...pw, newPassword: e.target.value }); if (pwErr.newPassword) setPwErr({ ...pwErr, newPassword: '' }); }} aria-invalid={!!pwErr.newPassword} placeholder="Minimum 6 characters" />
            <FieldError>{pwErr.newPassword}</FieldError>
          </div>
          <button className="primary">Update password</button>
        </form>
      </div>
    </>
  );
}
