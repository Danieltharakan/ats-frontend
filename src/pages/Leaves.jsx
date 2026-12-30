import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, Badge, Empty, FieldError, Loading, Modal, PageHead } from '../components/ui';
import { hasErrors, serverFieldErrors, todayISO } from '../utils/validation';

export default function Leaves() {
  const { user } = useAuth();
  const trainee = user.role === 'trainee';
  const { data, loading, error, reload } = useFetch('/leaves');
  const [form, setForm] = useState(null);
  const [fields, setFields] = useState({});
  const [err, setErr] = useState('');

  const open = () => { setForm({ fromDate: '', toDate: '', reason: '' }); setFields({}); setErr(''); };
  const close = () => { setForm(null); setFields({}); setErr(''); };

  const validate = (f) => {
    const today = todayISO();
    const reason = String(f.reason || '').trim();
    return {
      fromDate: !f.fromDate ? 'Start date is required' : f.fromDate < today ? 'Start date cannot be in the past' : '',
      toDate: !f.toDate ? 'End date is required' : f.fromDate && f.toDate < f.fromDate ? 'End date must be on or after start date' : '',
      reason: !reason ? 'Reason is required' : reason.length < 5 ? 'Reason must be at least 5 characters' : reason.length > 500 ? 'Reason must be 500 characters or fewer' : '',
    };
  };

  const apply = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setFields(errs);
    setErr('');
    if (hasErrors(errs)) return;
    try { await api.post('/leaves', { ...form, reason: form.reason.trim() }); close(); reload(); } catch (x) {
      const sErr = serverFieldErrors(x);
      if (Object.keys(sErr).length) setFields(sErr);
      setErr(errMsg(x));
    }
  };
  const decide = async (id, status) => { try { await api.put(`/leaves/${id}/decision`, { status }); reload(); } catch (x) { alert(errMsg(x)); } };
  const cancel = async (id) => { try { await api.delete('/leaves/' + id); reload(); } catch (x) { alert(errMsg(x)); } };

  return (
    <>
      <PageHead title={trainee ? 'Leave' : 'Leave requests'} sub={trainee ? 'Apply for leave and see the decision' : 'Approve or reject trainee leave'}>
        {trainee && <button className="primary" onClick={open}>Apply for leave</button>}
      </PageHead>
      <Alert>{error}</Alert>
      {loading ? <Loading /> : !data.length ? <Empty>No leave requests.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr>{!trainee && <th>Trainee</th>}<th>From</th><th>To</th><th>Reason</th><th>Status</th><th /></tr></thead>
          <tbody>{data.map((l) => (
            <tr key={l._id}>
              {!trainee && <td><strong>{l.trainee?.name}</strong></td>}
              <td>{l.fromDate}</td><td>{l.toDate}</td><td>{l.reason}</td>
              <td><Badge s={l.status} />{l.decidedBy && <span className="sub">by {l.decidedBy.name}</span>}</td>
              <td className="row">
                {!trainee && l.status === 'pending' && <><button className="small primary" onClick={() => decide(l._id, 'approved')}>Approve</button><button className="small danger" onClick={() => decide(l._id, 'rejected')}>Reject</button></>}
                {trainee && l.status === 'pending' && <button className="small" onClick={() => cancel(l._id)}>Cancel</button>}
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {form && (
        <Modal title="Apply for leave" onClose={close}>
          <form onSubmit={apply} noValidate>
            <Alert>{err}</Alert>
            <div className="grid2">
              <div className="field">
                <label htmlFor="l-from">From</label>
                <input id="l-from" type="date" min={todayISO()} value={form.fromDate} onChange={(e) => { setForm({ ...form, fromDate: e.target.value }); if (fields.fromDate || fields.toDate) setFields({ ...fields, fromDate: '', toDate: '' }); }} aria-invalid={!!fields.fromDate} />
                <FieldError>{fields.fromDate}</FieldError>
              </div>
              <div className="field">
                <label htmlFor="l-to">To</label>
                <input id="l-to" type="date" min={form.fromDate || todayISO()} value={form.toDate} onChange={(e) => { setForm({ ...form, toDate: e.target.value }); if (fields.toDate) setFields({ ...fields, toDate: '' }); }} aria-invalid={!!fields.toDate} />
                <FieldError>{fields.toDate}</FieldError>
              </div>
            </div>
            <div className="field">
              <label htmlFor="l-reason">Reason</label>
              <textarea id="l-reason" maxLength={500} value={form.reason} onChange={(e) => { setForm({ ...form, reason: e.target.value }); if (fields.reason) setFields({ ...fields, reason: '' }); }} aria-invalid={!!fields.reason} />
              <FieldError>{fields.reason}</FieldError>
            </div>
            <button className="primary">Send request</button>
          </form>
        </Modal>
      )}
    </>
  );
}
