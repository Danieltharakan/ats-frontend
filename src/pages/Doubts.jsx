import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { errMsg, fmtDate } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, Badge, Empty, FieldError, Loading, Modal, PageHead } from '../components/ui';
import { hasErrors, serverFieldErrors } from '../utils/validation';

export default function Doubts() {
  const { user } = useAuth();
  const trainee = user.role === 'trainee';
  const { data, loading, error, reload } = useFetch('/doubts');
  const { data: tasks } = useFetch(trainee ? '/tasks' : '/domains');
  const [form, setForm] = useState(null); // trainee: new or edit question
  const [reply, setReply] = useState(null); // staff: answering
  const [fields, setFields] = useState({});
  const [err, setErr] = useState('');

  const openNew = () => { setForm({ question: '', task: '' }); setFields({}); setErr(''); };
  const openEdit = (d) => { setForm({ _id: d._id, question: d.question || '', task: d.task?._id || '' }); setFields({}); setErr(''); };
  const closeForm = () => { setForm(null); setFields({}); setErr(''); };

  const saveQuestion = async (e) => {
    e.preventDefault();
    const q = String(form.question || '').trim();
    const errs = { question: !q ? 'Question is required' : q.length < 5 ? 'Question must be at least 5 characters' : q.length > 1000 ? 'Question must be 1000 characters or fewer' : '' };
    setFields(errs);
    setErr('');
    if (hasErrors(errs)) return;
    const payload = { question: q, task: form.task || '' };
    try {
      if (form._id) await api.put('/doubts/' + form._id, payload);
      else await api.post('/doubts', payload);
      closeForm();
      reload();
    } catch (x) {
      const sErr = serverFieldErrors(x);
      if (Object.keys(sErr).length) setFields(sErr);
      setErr(errMsg(x));
    }
  };
  const answer = async (e) => {
    e.preventDefault();
    const a = String(reply.answer || '').trim();
    const errs = { answer: !a ? 'Answer is required' : a.length < 2 ? 'Answer must be at least 2 characters' : a.length > 2000 ? 'Answer must be 2000 characters or fewer' : '' };
    setFields(errs);
    setErr('');
    if (hasErrors(errs)) return;
    try { await api.put(`/doubts/${reply._id}/answer`, { answer: a }); setReply(null); setFields({}); setErr(''); reload(); } catch (x) {
      const sErr = serverFieldErrors(x);
      if (Object.keys(sErr).length) setFields(sErr);
      setErr(errMsg(x));
    }
  };

  return (
    <>
      <PageHead title={trainee ? 'Ask a doubt' : 'Trainee queries'} sub={trainee ? 'Questions go to your trainer' : 'Answer questions from your trainees'}>
        {trainee && <button className="primary" onClick={openNew}>New question</button>}
      </PageHead>
      <Alert>{error}</Alert>
      {loading ? <Loading /> : !data.length ? <Empty>{trainee ? 'You have not asked anything yet.' : 'No queries from trainees.'}</Empty> : (
        <div className="list">{data.map((d) => (
          <div className="card" key={d._id}>
            <div className="item-head">
              <div><strong>{d.question}</strong><p className="muted">{!trainee && d.trainee?.name + ' · '}{d.task ? d.task.title + ' · ' : ''}{fmtDate(d.createdAt)}</p></div>
              <Badge s={d.status} />
            </div>
            {d.answer && <div className="feedback"><strong>{d.answeredBy?.name}:</strong> {d.answer}</div>}
            {trainee && d.status === 'open' && (
              <div className="row" style={{ marginTop: '.7rem' }}>
                <button className="small" onClick={() => openEdit(d)}>Edit</button>
              </div>
            )}
            {!trainee && <div className="row" style={{ marginTop: '.7rem' }}><button className="small" onClick={() => { setReply({ ...d, answer: d.answer || '' }); setFields({}); setErr(''); }}>{d.answer ? 'Edit answer' : 'Answer'}</button></div>}
          </div>
        ))}</div>
      )}
      {form && (
        <Modal title={form._id ? 'Edit question' : 'New question'} onClose={closeForm}>
          <form onSubmit={saveQuestion} noValidate>
            <Alert>{err}</Alert>
            <div className="field"><label htmlFor="d-task">Related task (optional)</label>
              <select id="d-task" value={form.task} onChange={(e) => setForm({ ...form, task: e.target.value })}><option value="">General</option>{(tasks || []).map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}</select></div>
            <div className="field">
              <label htmlFor="d-q">Your question</label>
              <textarea id="d-q" maxLength={1000} value={form.question} onChange={(e) => { setForm({ ...form, question: e.target.value }); if (fields.question) setFields({}); }} aria-invalid={!!fields.question} />
              <FieldError>{fields.question}</FieldError>
            </div>
            <button className="primary">{form._id ? 'Save changes' : 'Send question'}</button>
          </form>
        </Modal>
      )}
      {reply && (
        <Modal title="Answer query" onClose={() => { setReply(null); setFields({}); setErr(''); }}>
          <form onSubmit={answer} noValidate>
            <Alert>{err}</Alert>
            <p>{reply.question}</p>
            <div className="field">
              <label htmlFor="d-ans">Answer</label>
              <textarea id="d-ans" maxLength={2000} value={reply.answer} onChange={(e) => { setReply({ ...reply, answer: e.target.value }); if (fields.answer) setFields({}); }} aria-invalid={!!fields.answer} />
              <FieldError>{fields.answer}</FieldError>
            </div>
            <button className="primary">Send answer</button>
          </form>
        </Modal>
      )}
    </>
  );
}
