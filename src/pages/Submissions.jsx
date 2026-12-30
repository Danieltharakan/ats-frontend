import { useState } from 'react';
import { fileUrl, fmtDate } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, Badge, Empty, Files, Loading, PageHead } from '../components/ui';
import UploadModal from './UploadModal';

// Trainee: submission status, trainer feedback, resubmit.
export default function Submissions() {
  const { data, loading, error, reload } = useFetch('/submissions/me');
  const [target, setTarget] = useState(null);
  if (loading) return <Loading />;
  return (
    <>
      <PageHead title="Submissions & feedback" sub="Track every submission and read your trainer's comments" />
      <Alert>{error}</Alert>
      {!data.length ? <Empty>You have not submitted anything yet. Open My tasks to upload work.</Empty> : (
        <div className="list">{data.map((s) => (
          <div className="card" key={s._id}>
            <div className="item-head">
              <div><h3>{s.task?.title}</h3><p className="muted">Last updated {fmtDate(s.updatedAt)}{s.history?.length ? ` · attempt ${s.history.length + 1}` : ''}</p></div>
              <div className="row">{typeof s.score === 'number' && <strong>{s.score}/{s.task?.maxScore}</strong>}<Badge s={s.status} /></div>
            </div>
            <Files files={s.files} fileUrl={fileUrl} />
            {s.feedback && <div className="feedback">{s.feedback}</div>}
            {s.status === 'resubmission_requested' && <div className="row" style={{ marginTop: '.8rem' }}><button className="primary small" onClick={() => setTarget(s.task)}>Resubmit corrected work</button></div>}
          </div>
        ))}</div>
      )}
      {target && <UploadModal task={target} resubmit onClose={() => setTarget(null)} onDone={() => { setTarget(null); reload(); }} />}
    </>
  );
}
