import useFetch from '../hooks/useFetch';
import { Alert, Bar, Empty, Loading, PageHead } from '../components/ui';

export default function Analytics() {
  const { data, loading, error } = useFetch('/analytics/trainees');
  if (loading) return <Loading />;
  return (
    <>
      <PageHead title="Performance" sub="Scores, attendance and course progress (approved tasks ÷ assigned tasks)" />
      <Alert>{error}</Alert>
      {data.domains.length > 0 && (
        <div className="stats">{data.domains.map((d) => (
          <div className="stat" key={d.name}><b>{d.progress}%</b><span>{d.name} · {d.trainees} trainees · avg score {d.avgScore}% · attendance {d.attendancePct}%</span></div>
        ))}</div>
      )}
      {!data.rows.length ? <Empty>No trainee data yet.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Trainee</th><th>Progress</th><th>Tasks (approved / assigned)</th><th>Avg score</th><th>Attendance</th></tr></thead>
          <tbody>{data.rows.map((r) => (
            <tr key={r.trainee._id}>
              <td><strong>{r.trainee.name}</strong></td>
              <td><Bar value={r.progress} /> <span className="sub">{r.progress}%</span></td>
              <td>{r.approved} / {r.assigned}</td><td>{r.avgScore}%</td>
              <td><Bar value={r.attendancePct} /> <span className="sub">{r.attendancePct}% ({r.present}/{r.workingDays} days)</span></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}
