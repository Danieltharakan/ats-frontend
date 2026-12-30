import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { errMsg, fmtTime } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, Badge, Bar, Empty, Loading, PageHead } from '../components/ui';

export default function Attendance() {
  const { user } = useAuth();
  if (user.role === 'trainee') return <MyAttendance />;
  if (user.role === 'trainer') return <TrainerAttendance />;
  return <AdminAttendance />;
}

function MyAttendance({ embedded = false }) {
  const { data, loading, reload } = useFetch('/attendance/me');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const checkIn = async () => {
    setBusy(true);
    try { await api.post('/attendance/check-in'); setError(''); reload(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  if (loading) return <Loading />;
  return (
    <>
      {!embedded && (
        <PageHead title="Attendance" sub="Check in once each day">
          <button className="primary" onClick={checkIn} disabled={busy || !!data.today}>{data.today ? 'Checked in today' : 'Check in now'}</button>
        </PageHead>
      )}
      <Alert>{error}</Alert>
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="item-head" style={{ marginBottom: '.6rem' }}>
          <div>
            <h3>{data.percent}% attendance</h3>
            <p className="muted">{data.present} of {data.workingDays} working days{data.today ? ` · today: ${data.today.status} at ${fmtTime(data.today.checkIn)}` : ''}</p>
          </div>
          {embedded && (
            <button className="primary" onClick={checkIn} disabled={busy || !!data.today}>
              {data.today ? 'Checked in today' : 'Check in now'}
            </button>
          )}
        </div>
        <Bar value={data.percent} />
      </div>
      {!data.records.length ? <Empty>No check-ins yet.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Date</th><th>Check-in</th><th>Status</th></tr></thead>
          <tbody>{data.records.map((r) => <tr key={r._id}><td>{r.date}</td><td>{fmtTime(r.checkIn)}</td><td><Badge s={r.status} /></td></tr>)}</tbody>
        </table></div>
      )}
    </>
  );
}

function TrainerAttendance() {
  const [tab, setTab] = useState('mine');
  const [date, setDate] = useState('');
  const { data, loading, error } = useFetch('/attendance' + (date ? '?date=' + date : ''));
  return (
    <>
      <PageHead title="Attendance" sub={tab === 'mine' ? 'Mark your daily check-in and view history' : 'Trainee check-in records'}>
        {tab === 'trainees' && (
          <input type="date" value={date || data?.date || ''} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        )}
      </PageHead>
      <div className="toolbar">
        <button className={tab === 'mine' ? 'primary' : ''} onClick={() => setTab('mine')}>My attendance</button>
        <button className={tab === 'trainees' ? 'primary' : ''} onClick={() => setTab('trainees')}>My trainees</button>
      </div>
      {tab === 'mine' ? <MyAttendance embedded /> : (
        <>
          <Alert>{error}</Alert>
          {loading ? <Loading /> : !data.rows.length ? <Empty>No active trainees to show.</Empty> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Trainee</th><th>Domain</th><th>Check-in</th><th>Status</th></tr></thead>
              <tbody>{data.rows.map((r) => (
                <tr key={r.trainee._id}><td><strong>{r.trainee.name}</strong><span className="sub">{r.trainee.email}</span></td><td>{r.trainee.domain?.name || '—'}</td><td>{fmtTime(r.checkIn)}</td><td><Badge s={r.status} /></td></tr>
              ))}</tbody>
            </table></div>
          )}
        </>
      )}
    </>
  );
}

function AdminAttendance() {
  const [tab, setTab] = useState('trainee');
  const [date, setDate] = useState('');
  const qs = `?role=${tab}${date ? '&date=' + date : ''}`;
  const { data, loading, error } = useFetch('/attendance' + qs);
  const label = tab === 'trainer' ? 'Trainer' : 'Trainee';
  return (
    <>
      <PageHead title="Attendance" sub={tab === 'trainer' ? 'Trainer check-in records' : 'Trainee check-in records'}>
        <input type="date" value={date || data?.date || ''} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
      </PageHead>
      <div className="toolbar">
        <button className={tab === 'trainee' ? 'primary' : ''} onClick={() => setTab('trainee')}>Trainees</button>
        <button className={tab === 'trainer' ? 'primary' : ''} onClick={() => setTab('trainer')}>Trainers</button>
      </div>
      <Alert>{error}</Alert>
      {loading ? <Loading /> : !data.rows.length ? <Empty>No active {label.toLowerCase()}s to show.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr><th>{label}</th><th>Domain</th><th>Check-in</th><th>Status</th></tr></thead>
          <tbody>{data.rows.map((r) => (
            <tr key={r.trainee._id}><td><strong>{r.trainee.name}</strong><span className="sub">{r.trainee.email}</span></td><td>{r.trainee.domain?.name || '—'}</td><td>{fmtTime(r.checkIn)}</td><td><Badge s={r.status} /></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}
