import { useState } from 'react';
import api, { errMsg, fileUrl, fmtDate } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, Badge, Empty, FieldError, Files, Loading, Modal, PageHead } from '../components/ui';
import { hasErrors, serverFieldErrors } from '../utils/validation';

// pendingOnly = "Pending reviews"; otherwise "Reports & documents" with a status filter.
export default function Reviews({ pendingOnly }) {
  const [status, setStatus] = useState(pendingOnly ? 'submitted' : '');
  const { data, loading, error, reload } = useFetch('/submissions' + (status ? '?status=' + status : ''));
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ score: '', feedback: '' });
  const [fields, setFields] = useState({});
  const [err, setErr] = useState('');

  const open = (s) => { setSel(s); setForm({ score: s.score ?? '', feedback: s.feedback || '' }); setFields({}); setErr(''); };
  const act = async (action) => {
    const max = sel.task?.maxScore ?? 100;
    const feedback = String(form.feedback || '').trim();
    const errs = {};
    if (action === 'request_resubmission') {
      if (!feedback || feedback.length < 5) errs.feedback = 'Write feedback explaining the correction needed (min 5 characters)';
    } else if (form.score === '' || form.score === null || form.score === undefined) {
      errs.score = `Enter a score between 0 and ${max} to approve`;
    }
    if (form.score !== '' && form.score !== null && form.score !== undefined) {
      const n = Number(form.score);
      if (Number.isNaN(n) || n < 0 || n > max) errs.score = `Score must be between 0 and ${max}`;
    }
    if (feedback.length > 1000) errs.feedback = 'Feedback must be 1000 characters or fewer';
    setFields(errs);
    setErr('');
    if (hasErrors(errs)) return;
    try {
      await api.put(`/submissions/${sel._id}/review`, { ...form, feedback, action });
      setSel(null); reload();
    } catch (e) {
      const sErr = serverFieldErrors(e);
      if (Object.keys(sErr).length) setFields(sErr);
      setErr(errMsg(e));
    }
  };

  return (
    <>
      <PageHead title={pendingOnly ? 'Pending reviews' : 'Reports & documents'} sub={pendingOnly ? 'Submissions waiting for your review' : 'Review, score and give feedback'} />
      {!pendingOnly && (
        <div className="toolbar">
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option><option value="submitted">Pending review</option><option value="approved">Approved</option><option value="resubmission_requested">Resubmission requested</option>
          </select>
        </div>
      )}
      <Alert>{error}</Alert>
      {loading ? <Loading /> : !data.length ? <Empty>{pendingOnly ? 'Nothing waiting for review.' : 'No submissions found.'}</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Trainee</th><th>Task</th><th>Files</th><th>Updated</th><th>Score</th><th>Status</th><th /></tr></thead>
          <tbody>{data.map((s) => (
            <tr key={s._id}>
              <td><strong>{s.trainee?.name}</strong></td><td>{s.task?.title}</td>
              <td><Files files={s.files} fileUrl={fileUrl} />{!s.files.length && '—'}</td>
              <td>{fmtDate(s.updatedAt)}</td>
              <td>{typeof s.score === 'number' ? `${s.score}/${s.task?.maxScore}` : '—'}</td>
              <td><Badge s={s.status} /></td>
              <td><button className="small" onClick={() => open(s)}>{s.status === 'submitted' ? 'Review' : 'Open'}</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {sel && (
        <Modal title={`${sel.trainee?.name}: ${sel.task?.title}`} wide onClose={() => setSel(null)}>
          <Alert>{err}</Alert>
          <Files files={sel.files} fileUrl={fileUrl} />
          {sel.note && <p><strong>Trainee note:</strong> {sel.note}</p>}
          {sel.history?.length > 0 && <p className="muted">{sel.history.length} earlier attempt(s) on record.</p>}
          <div className="field" style={{ marginTop: '1rem' }}>
            <label htmlFor="r-score">Score (out of {sel.task?.maxScore})</label>
            <input id="r-score" type="number" min="0" max={sel.task?.maxScore} value={form.score} onChange={(e) => { setForm({ ...form, score: e.target.value }); if (fields.score) setFields({ ...fields, score: '' }); }} aria-invalid={!!fields.score} />
            <FieldError>{fields.score}</FieldError>
          </div>
          <div className="field">
            <label htmlFor="r-fb">Feedback</label>
            <textarea id="r-fb" maxLength={1000} value={form.feedback} onChange={(e) => { setForm({ ...form, feedback: e.target.value }); if (fields.feedback) setFields({ ...fields, feedback: '' }); }} aria-invalid={!!fields.feedback} />
            <FieldError>{fields.feedback}</FieldError>
          </div>
          <div className="row">
            <button className="primary" onClick={() => act('approve')}>Approve with score</button>
            <button onClick={() => act('request_resubmission')}>Request correction</button>
          </div>
        </Modal>
      )}
    </>
  );
}
