import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { errMsg, fmtDate } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, Empty, FieldError, Loading, Modal, PageHead } from '../components/ui';
import { hasErrors, serverFieldErrors } from '../utils/validation';

export default function Notifications() {
  const { user } = useAuth();
  const staff = user.role !== 'trainee';
  const [tab, setTab] = useState('inbox');
  const inbox = useFetch('/notifications');
  const sent = useFetch(staff ? '/notifications/sent' : '/notifications');
  const { data: domains } = useFetch('/domains');
  const [form, setForm] = useState(null);
  const [fields, setFields] = useState({});
  const [err, setErr] = useState('');

  const send = async (e) => {
    e.preventDefault();
    const title = String(form.title || '').trim();
    const message = String(form.message || '').trim();
    const errs = {
      title: !title ? 'Title is required' : title.length < 3 ? 'Title must be at least 3 characters' : title.length > 100 ? 'Title must be 100 characters or fewer' : '',
      message: !message ? 'Message is required' : message.length < 5 ? 'Message must be at least 5 characters' : message.length > 1000 ? 'Message must be 1000 characters or fewer' : '',
      domain: form.audience === 'domain' && !form.domain ? 'Choose a domain' : '',
    };
    setFields(errs);
    setErr('');
    if (hasErrors(errs)) return;
    try { await api.post('/notifications', { ...form, title, message }); setForm(null); setFields({}); setErr(''); sent.reload(); inbox.reload(); setTab('sent'); } catch (x) {
      const sErr = serverFieldErrors(x);
      if (Object.keys(sErr).length) setFields(sErr);
      setErr(errMsg(x));
    }
  };
  const read = async (n) => { if (!n.read) { await api.put(`/notifications/${n._id}/read`); inbox.reload(); } };
  const del = async (n) => { if (confirm('Delete this announcement?')) { await api.delete('/notifications/' + n._id); sent.reload(); } };
  const list = tab === 'inbox' || !staff ? inbox : sent;

  return (
    <>
      <PageHead title={staff ? 'Notifications' : 'Announcements'} sub={staff ? 'Send announcements and see what you have received' : 'Notices from your trainer and admin'}>
        {staff && <button className="primary" onClick={() => { setForm({ title: '', message: '', audience: 'trainees', domain: '' }); setFields({}); setErr(''); }}>New announcement</button>}
      </PageHead>
      {staff && (
        <div className="toolbar">
          <button className={tab === 'inbox' ? 'primary' : ''} onClick={() => setTab('inbox')}>Received</button>
          <button className={tab === 'sent' ? 'primary' : ''} onClick={() => setTab('sent')}>Sent</button>
        </div>
      )}
      {list.loading ? <Loading /> : !list.data?.length ? <Empty>Nothing here yet.</Empty> : (
        <div className="list">{list.data.map((n) => (
          <div className="card" key={n._id} onClick={() => tab === 'inbox' && read(n)} style={{ borderLeft: tab === 'inbox' && !n.read ? '4px solid var(--teal)' : undefined }}>
            <div className="item-head">
              <h3>{n.title}</h3>
              <span className="muted">{fmtDate(n.createdAt)}</span>
            </div>
            <p style={{ marginBottom: '.3rem' }}>{n.message}</p>
            <span className="muted">{tab === 'sent' && staff ? `Sent to ${n.recipientCount} people` : n.sender ? 'From ' + n.sender.name : ''}</span>
            {tab === 'sent' && staff && <div><button className="small danger" onClick={() => del(n)}>Delete</button></div>}
          </div>
        ))}</div>
      )}
      {form && (
        <Modal title="New announcement" onClose={() => { setForm(null); setFields({}); setErr(''); }}>
          <form onSubmit={send} noValidate>
            <Alert>{err}</Alert>
            <div className="field"><label htmlFor="n-aud">Send to</label>
              <select id="n-aud" value={form.audience} onChange={(e) => { setForm({ ...form, audience: e.target.value }); if (fields.domain) setFields({ ...fields, domain: '' }); }}>
                <option value="trainees">{user.role === 'admin' ? 'All trainees' : 'All my trainees'}</option>
                <option value="domain">Trainees in a domain</option>
                {user.role === 'admin' && <><option value="trainers">All trainers</option><option value="everyone">Everyone</option></>}
              </select></div>
            {form.audience === 'domain' && (
              <div className="field">
                <label htmlFor="n-dom">Domain</label>
                <select id="n-dom" value={form.domain} onChange={(e) => { setForm({ ...form, domain: e.target.value }); if (fields.domain) setFields({ ...fields, domain: '' }); }} aria-invalid={!!fields.domain}><option value="">Choose a domain</option>{(domains || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select>
                <FieldError>{fields.domain}</FieldError>
              </div>
            )}
            <div className="field">
              <label htmlFor="n-title">Title</label>
              <input id="n-title" maxLength={100} value={form.title} onChange={(e) => { setForm({ ...form, title: e.target.value }); if (fields.title) setFields({ ...fields, title: '' }); }} aria-invalid={!!fields.title} />
              <FieldError>{fields.title}</FieldError>
            </div>
            <div className="field">
              <label htmlFor="n-msg">Message</label>
              <textarea id="n-msg" maxLength={1000} value={form.message} onChange={(e) => { setForm({ ...form, message: e.target.value }); if (fields.message) setFields({ ...fields, message: '' }); }} aria-invalid={!!fields.message} />
              <FieldError>{fields.message}</FieldError>
            </div>
            <button className="primary">Send announcement</button>
          </form>
        </Modal>
      )}
    </>
  );
}
