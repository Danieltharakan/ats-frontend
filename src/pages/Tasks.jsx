import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { errMsg, fileUrl, fmtDate } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, Badge, Empty, FieldError, Files, Loading, Modal, PageHead } from '../components/ui';
import UploadModal from './UploadModal';
import { MAX_UPLOAD_FILES, hasErrors, serverFieldErrors, todayISO, validateFiles } from '../utils/validation';

export default function Tasks() {
  const { user } = useAuth();
  return user.role === 'trainee' ? <MyTasks /> : <StaffTasks />;
}

function MyTasks() {
  const { data, loading, error, reload } = useFetch('/tasks');
  const [target, setTarget] = useState(null);
  if (loading) return <Loading />;
  return (
    <>
      <PageHead title="My tasks" sub="Download materials and upload your work" />
      <Alert>{error}</Alert>
      {!data.length ? <Empty>No tasks assigned yet.</Empty> : (
        <div className="list">{data.map((t) => {
          const s = t.submission;
          const canSubmit = !s || s.status === 'resubmission_requested';
          return (
            <div className="card" key={t._id}>
              <div className="item-head">
                <div><h3>{t.title}</h3><p className="muted">{t.domain?.name || 'General'} · by {t.assignedBy?.name} · due {fmtDate(t.dueDate)} · {t.maxScore} marks</p></div>
                {s ? <Badge s={s.status} /> : <span className="badge grey">Not submitted</span>}
              </div>
              {t.description && <p>{t.description}</p>}
              <Files files={t.attachments} fileUrl={fileUrl} />
              {s?.status === 'resubmission_requested' && s.feedback && <div className="feedback"><strong>Correction needed:</strong> {s.feedback}</div>}
              <div className="row" style={{ marginTop: '.8rem' }}>
                {canSubmit ? <button className="primary small" onClick={() => setTarget(t)}>{s ? 'Resubmit' : 'Upload work'}</button> : <span className="muted">Submitted {fmtDate(s.updatedAt)}</span>}
              </div>
            </div>
          );
        })}</div>
      )}
      {target && <UploadModal task={target} resubmit={!!target.submission} onClose={() => setTarget(null)} onDone={() => { setTarget(null); reload(); }} />}
    </>
  );
}

const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

function StaffTasks() {
  const { user } = useAuth();
  const { data, loading, reload } = useFetch('/tasks');
  const { data: domains } = useFetch('/domains');
  const { data: trainees } = useFetch('/users?role=trainee&status=active');
  const [form, setForm] = useState(null);
  const [origDue, setOrigDue] = useState('');
  const [keptFiles, setKeptFiles] = useState([]);
  const [files, setFiles] = useState([]);
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');

  const openNew = () => {
    setForm({ title: '', description: '', dueDate: '', maxScore: 100, domain: '', mode: 'batch', traineeIds: [] });
    setOrigDue('');
    setKeptFiles([]);
    setFiles([]);
    setFields({});
    setError('');
  };
  const openEdit = (t) => {
    const due = toInputDate(t.dueDate);
    setForm({
      _id: t._id,
      title: t.title || '',
      description: t.description || '',
      dueDate: due,
      maxScore: t.maxScore ?? 100,
      domain: t.domain?._id || '',
      mode: t.mode || 'batch',
      traineeIds: t.traineeIds || [],
    });
    setOrigDue(due);
    setKeptFiles(t.attachments || []);
    setFiles([]);
    setFields({});
    setError('');
  };
  const close = () => { setForm(null); setKeptFiles([]); setFiles([]); setFields({}); setError(''); };

  const set = (k) => (e) => {
    const v = e.target.value;
    setForm((p) => ({ ...p, [k]: v }));
    if (fields[k]) setFields((p) => ({ ...p, [k]: '' }));
  };
  const toggle = (id) => {
    setForm((p) => ({ ...p, traineeIds: p.traineeIds.includes(id) ? p.traineeIds.filter((i) => i !== id) : [...p.traineeIds, id] }));
    if (fields.traineeIds) setFields((p) => ({ ...p, traineeIds: '' }));
  };
  const removeKept = (path) => {
    const next = keptFiles.filter((f) => f.path !== path);
    setKeptFiles(next);
    if (fields.files) {
      const totalErr = next.length + files.length > MAX_UPLOAD_FILES ? `You can attach up to ${MAX_UPLOAD_FILES} files total` : '';
      setFields((p) => ({ ...p, files: totalErr || validateFiles(files) }));
    }
  };

  const validate = (f, fl, kept) => {
    const title = String(f.title || '').trim();
    const maxScoreNum = f.maxScore === '' ? NaN : Number(f.maxScore);
    const unchangedPast = f._id && origDue && f.dueDate === origDue;
    const totalFilesErr = kept.length + fl.length > MAX_UPLOAD_FILES ? `You can attach up to ${MAX_UPLOAD_FILES} files total` : '';
    return {
      title: !title ? 'Task title is required' : title.length < 3 ? 'Task title must be at least 3 characters' : title.length > 120 ? 'Task title must be 120 characters or fewer' : '',
      description: String(f.description || '').trim().length > 2000 ? 'Instructions must be 2000 characters or fewer' : '',
      dueDate: !f.dueDate ? 'Due date is required' : !unchangedPast && f.dueDate < todayISO() ? 'Due date cannot be in the past' : '',
      maxScore: !Number.isInteger(maxScoreNum) || maxScoreNum < 1 || maxScoreNum > 1000 ? 'Enter a whole number between 1 and 1000' : '',
      traineeIds: f.mode === 'individual' && !f.traineeIds.length ? 'Select at least one trainee' : '',
      files: totalFilesErr || validateFiles(fl),
    };
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = validate(form, files, keptFiles);
    setFields(errs);
    setError('');
    if (hasErrors(errs)) return;
    const fd = new FormData();
    ['title', 'description', 'dueDate', 'maxScore', 'domain', 'mode'].forEach((k) => fd.append(k, typeof form[k] === 'string' ? form[k].trim() : form[k]));
    form.traineeIds.forEach((id) => fd.append('traineeIds', id));
    if (form._id) {
      if (keptFiles.length) keptFiles.forEach((f) => fd.append('keepAttachments', f.path));
      else fd.append('keepAttachments', '');
    }
    files.forEach((f) => fd.append('files', f));
    try {
      if (form._id) await api.put('/tasks/' + form._id, fd);
      else await api.post('/tasks', fd);
      close(); reload();
    } catch (err) {
      const sErr = serverFieldErrors(err);
      if (Object.keys(sErr).length) setFields(sErr);
      setError(errMsg(err));
    }
  };
  const del = async (t) => {
    if (!confirm(`Delete "${t.title}" and its submissions?`)) return;
    try { await api.delete('/tasks/' + t._id); reload(); } catch (err) { alert(errMsg(err)); }
  };

  const canManage = (t) => user.role === 'admin' || t.assignedBy?._id === user._id;

  return (
    <>
      <PageHead title="Tasks" sub="Assign work to individuals or a whole batch">
        <button className="primary" onClick={openNew}>Assign task</button>
      </PageHead>
      {loading ? <Loading /> : !data.length ? <Empty>No tasks yet. Assign the first one.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Task</th><th>Domain</th><th>Assigned</th><th>Submitted</th><th>Due</th><th /></tr></thead>
          <tbody>{data.map((t) => (
            <tr key={t._id}>
              <td><strong>{t.title}</strong><span className="sub">by {t.assignedBy?.name} · {t.mode}</span><Files files={t.attachments} fileUrl={fileUrl} /></td>
              <td>{t.domain?.name || '—'}</td><td>{t.assignedCount}</td><td>{t.submissionCount}</td><td>{fmtDate(t.dueDate)}</td>
              <td className="row">{canManage(t) && <>
                <button className="small" onClick={() => openEdit(t)}>Edit</button>
                <button className="small danger" onClick={() => del(t)}>Delete</button>
              </>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {form && (
        <Modal title={form._id ? 'Edit task' : 'Assign task'} wide onClose={close}>
          <form onSubmit={save} noValidate>
            <Alert>{error}</Alert>
            <div className="field">
              <label htmlFor="t-title">Title</label>
              <input id="t-title" value={form.title} maxLength={120} onChange={set('title')} aria-invalid={!!fields.title} placeholder="e.g. Build a REST API" />
              <FieldError>{fields.title}</FieldError>
            </div>
            <div className="field">
              <label htmlFor="t-desc">Instructions</label>
              <textarea id="t-desc" value={form.description} maxLength={2000} onChange={set('description')} aria-invalid={!!fields.description} placeholder="Describe requirements and deliverables" />
              <FieldError>{fields.description}</FieldError>
            </div>
            <div className="grid2">
              <div className="field">
                <label htmlFor="t-due">Due date</label>
                <input id="t-due" type="date" min={form._id && origDue && origDue < todayISO() ? origDue : todayISO()} value={form.dueDate} onChange={set('dueDate')} aria-invalid={!!fields.dueDate} />
                <FieldError>{fields.dueDate}</FieldError>
              </div>
              <div className="field">
                <label htmlFor="t-score">Maximum score</label>
                <input id="t-score" type="number" min="1" max="1000" step="1" value={form.maxScore} onChange={set('maxScore')} aria-invalid={!!fields.maxScore} />
                <FieldError>{fields.maxScore}</FieldError>
              </div>
            </div>
            <div className="grid2">
              <div className="field"><label htmlFor="t-mode">Assign to</label>
                <select id="t-mode" value={form.mode} onChange={set('mode')}><option value="batch">Batch (all trainees in a domain)</option><option value="individual">Individual trainees</option></select></div>
              <div className="field"><label htmlFor="t-domain">Domain</label>
                <select id="t-domain" value={form.domain} onChange={set('domain')}><option value="">{form.mode === 'batch' ? 'All domains' : 'None'}</option>{(domains || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></div>
            </div>
            {form.mode === 'individual' && (
              <div className="field">
                <label>Trainees</label>
                <div className={'pick' + (fields.traineeIds ? ' invalid' : '')}>
                  {!(trainees || []).length ? <span className="muted">No active trainees available</span> : (trainees || []).map((t) => (
                    <label className="check" key={t._id}><input type="checkbox" checked={form.traineeIds.includes(t._id)} onChange={() => toggle(t._id)} />{t.name}<span className="muted"> {t.domain?.name}</span></label>
                  ))}
                </div>
                <FieldError>{fields.traineeIds}</FieldError>
              </div>
            )}
            {keptFiles.length > 0 && (
              <div className="field">
                <label>Current attachments</label>
                <div className="list" style={{ gap: '.45rem' }}>
                  {keptFiles.map((f) => (
                    <div key={f.path} className="row" style={{ justifyContent: 'space-between', padding: '.4rem .7rem', background: 'var(--surface-soft)', borderRadius: '8px', border: '1px solid var(--line)' }}>
                      <a href={fileUrl(f.path)} target="_blank" rel="noreferrer" download>{f.name}</a>
                      <button type="button" className="small danger" onClick={() => removeKept(f.path)}>Remove</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="field">
              <label htmlFor="t-files">{form._id ? 'Add more learning materials' : 'Learning materials'}</label>
              <input id="t-files" type="file" multiple onChange={(e) => {
                const picked = [...e.target.files];
                setFiles(picked);
                const totalErr = keptFiles.length + picked.length > MAX_UPLOAD_FILES ? `You can attach up to ${MAX_UPLOAD_FILES} files total` : '';
                setFields((p) => ({ ...p, files: totalErr || validateFiles(picked) }));
              }} aria-invalid={!!fields.files} />
              <span className="field-hint">Up to 8 files total, max 25 MB each.</span>
              <FieldError>{fields.files}</FieldError>
            </div>
            <button className="primary">{form._id ? 'Save changes' : 'Assign task'}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
