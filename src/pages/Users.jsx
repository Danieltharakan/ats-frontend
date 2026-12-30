import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, Badge, Empty, FieldError, Loading, Modal, PageHead } from '../components/ui';
import {
  COUNTRY_CODES,
  hasErrors,
  onlyDigits10,
  serverFieldErrors,
  splitPhone,
  validateEmail,
  validatePassword,
  validatePersonName,
  validatePhone,
} from '../utils/validation';

// One page for trainees and trainers. Only admins can add/edit/delete.
export default function Users({ role }) {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const isTrainee = role === 'trainee';
  const [filter, setFilter] = useState('');
  const { data, loading, reload } = useFetch(`/users?role=${role}${filter ? '&domain=' + filter : ''}`);
  const { data: domains } = useFetch('/domains');
  const { data: trainers } = useFetch(isAdmin && isTrainee ? '/users?role=trainer' : '/domains');
  const [form, setForm] = useState(null);
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');

  const blank = { name: '', email: '', password: '', countryCode: '+91', phone: '', domain: '', trainer: '', status: 'active', role };
  const openAdd = () => { setForm(blank); setFields({}); setError(''); };
  const openEdit = (u) => {
    const p = splitPhone(u.phone);
    setForm({ ...u, password: '', countryCode: p.countryCode, phone: p.phone, domain: u.domain?._id || '', trainer: u.trainer?._id || '' });
    setFields({});
    setError('');
  };
  const close = () => { setForm(null); setFields({}); setError(''); };

  const set = (k) => (e) => {
    const v = e.target.value;
    setForm((prev) => ({ ...prev, [k]: v }));
    if (fields[k]) setFields((prev) => ({ ...prev, [k]: '' }));
  };

  const setPhone = (e) => {
    const digits = onlyDigits10(e.target.value);
    setForm((prev) => ({ ...prev, phone: digits }));
    if (fields.phone) setFields((prev) => ({ ...prev, phone: '' }));
  };

  const validate = (f) => ({
    name: validatePersonName(f.name),
    email: validateEmail(f.email),
    phone: validatePhone(f.countryCode, f.phone),
    password: validatePassword(f.password, { required: !f._id, label: f._id ? 'New password' : 'Password' }),
  });

  const save = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setFields(errs);
    setError('');
    if (hasErrors(errs)) return;
    const body = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: `${form.countryCode} ${form.phone}`,
    };
    if (!body.password) delete body.password;
    try {
      if (form._id) await api.put('/users/' + form._id, body);
      else await api.post('/users', body);
      close(); reload();
    } catch (err) {
      const sErr = serverFieldErrors(err);
      if (Object.keys(sErr).length) setFields(sErr);
      setError(errMsg(err));
    }
  };
  const del = async (u) => {
    if (!confirm(`Delete ${u.name}? This removes their submissions too.`)) return;
    try { await api.delete('/users/' + u._id); reload(); } catch (err) { setError(errMsg(err)); }
  };
  const label = isTrainee ? 'trainee' : 'trainer';

  return (
    <>
      <PageHead title={isTrainee ? (isAdmin ? 'Trainees' : 'My trainees') : 'Trainers'} sub={isTrainee ? 'Active trainees and the reviews waiting on them' : 'Trainer profiles and assignments'}>
        {isAdmin && <button className="primary" onClick={openAdd}>Add {label}</button>}
      </PageHead>
      <div className="toolbar">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by domain">
          <option value="">All domains</option>
          {(domains || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
      </div>
      {!form && <Alert>{error}</Alert>}
      {loading ? <Loading /> : !data.length ? <Empty>No {label}s found.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr>
            <th>Name</th><th>Domain</th>{isTrainee ? <><th>Trainer</th><th>Pending reviews</th></> : <th>Assigned trainees</th>}<th>Status</th>{isAdmin && <th />}
          </tr></thead>
          <tbody>{data.map((u) => (
            <tr key={u._id}>
              <td><strong>{u.name}</strong><span className="sub">{u.email}{u.phone ? ' · ' + u.phone : ''}</span></td>
              <td>{u.domain?.name || '—'}</td>
              {isTrainee ? <><td>{u.trainer?.name || '—'}</td><td>{u.pendingReviews}</td></> : <td>{u.traineeCount}</td>}
              <td><Badge s={u.status} /></td>
              {isAdmin && <td className="row">
                <button className="small" onClick={() => openEdit(u)}>Edit</button>
                <button className="small danger" onClick={() => del(u)}>Delete</button>
              </td>}
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {form && (
        <Modal title={(form._id ? 'Edit ' : 'Add ') + label} wide onClose={close}>
          <form onSubmit={save} noValidate>
            <Alert>{error}</Alert>
            <div className="grid2">
              <div className="field">
                <label htmlFor="u-name">Full name</label>
                <input
                  id="u-name"
                  value={form.name}
                  onChange={set('name')}
                  onBlur={() => setFields((p) => ({ ...p, name: validatePersonName(form.name) }))}
                  aria-invalid={!!fields.name}
                  maxLength={80}
                  placeholder="e.g. Rahul Nair"
                />
                <FieldError>{fields.name}</FieldError>
              </div>
              <div className="field">
                <label htmlFor="u-phone">Mobile number (10 digits)</label>
                <div className="phone-group">
                  <select
                    aria-label="Country code"
                    value={form.countryCode}
                    onChange={(e) => {
                      const cc = e.target.value;
                      setForm((p) => ({ ...p, countryCode: cc }));
                      if (fields.phone) setFields((p) => ({ ...p, phone: validatePhone(cc, form.phone) }));
                    }}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    id="u-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9876543210"
                    value={form.phone}
                    onChange={setPhone}
                    onBlur={() => setFields((p) => ({ ...p, phone: validatePhone(form.countryCode, form.phone) }))}
                    aria-invalid={!!fields.phone}
                  />
                </div>
                <FieldError>{fields.phone}</FieldError>
              </div>
            </div>
            <div className="field">
              <label htmlFor="u-email">Email</label>
              <input
                id="u-email"
                type="email"
                value={form.email}
                onChange={set('email')}
                onBlur={() => setFields((p) => ({ ...p, email: validateEmail(form.email) }))}
                aria-invalid={!!fields.email}
                placeholder="name@ats.com"
              />
              <FieldError>{fields.email}</FieldError>
            </div>
            <div className="field">
              <label htmlFor="u-pw">{form._id ? 'New password (leave blank to keep)' : 'Password'}</label>
              <input
                id="u-pw"
                type="password"
                value={form.password}
                onChange={set('password')}
                onBlur={() => setFields((p) => ({ ...p, password: validatePassword(form.password, { required: !form._id, label: form._id ? 'New password' : 'Password' }) }))}
                aria-invalid={!!fields.password}
                maxLength={64}
                placeholder="Minimum 6 characters"
              />
              <FieldError>{fields.password}</FieldError>
            </div>
            <div className="grid2">
              <div className="field"><label htmlFor="u-domain">Domain</label>
                <select id="u-domain" value={form.domain} onChange={set('domain')}><option value="">None</option>{(domains || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></div>
              <div className="field"><label htmlFor="u-status">Status</label>
                <select id="u-status" value={form.status} onChange={set('status')}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
            </div>
            {isTrainee && (
              <div className="field"><label htmlFor="u-trainer">Assigned trainer</label>
                <select id="u-trainer" value={form.trainer} onChange={set('trainer')}><option value="">None</option>{(trainers || []).filter((t) => t.role === 'trainer').map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</select></div>
            )}
            <button className="primary">Save {label}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
