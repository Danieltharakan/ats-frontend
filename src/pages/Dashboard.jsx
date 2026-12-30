import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useFetch from '../hooks/useFetch';
import { Bar, Loading, PageHead, Alert } from '../components/ui';
import NotificationBell from '../components/NotificationBell';
import DonutChart from '../components/DonutChart';
import { useCountUp } from '../hooks/useMotion';

function Num({ value, suffix = '' }) {
  const ref = useCountUp(value);
  return <b><span ref={ref}>{value}</span>{suffix}</b>;
}

const STAFF = [
  ['activeTrainees', 'Active trainees', '/trainees'], ['presentToday', 'Checked in today', '/attendance'],
  ['pendingReviews', 'Pending reviews', '/reviews', true], ['tasks', 'Tasks assigned', '/tasks'],
  ['pendingLeaves', 'Leave requests waiting', '/leaves', true], ['openDoubts', 'Open trainee queries', '/doubts', true],
];

const COLORS = {
  green: '#16a34a',
  amber: '#f59e0b',
  violet: '#6d59b3',
  red: '#dc2626',
  slate: '#cbd5e1',
  domain: ['#5b46a6', '#8f7ed6', '#3f2e78', '#16a34a', '#f59e0b', '#0ea5e9', '#ec4899'],
};

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/analytics/overview');
  if (loading) return <Loading />;
  if (error) return <Alert>{error}</Alert>;

  if (user.role === 'trainee') {
    const ch = data.charts || {};
    const att = ch.attendance || {};
    const tks = ch.tasks || {};
    return (
      <>
        <PageHead title={`Hello, ${user.name.split(' ')[0]}`} sub="Your progress at a glance">
          <NotificationBell />
        </PageHead>
        <div className="stats">
          <div className="stat"><Num value={data.attendancePct} suffix="%" /><span>Attendance ({data.present} of {data.workingDays} days)</span></div>
          <div className="stat"><Num value={data.assigned} /><span>Tasks assigned</span></div>
          <div className="stat"><Num value={data.submitted} /><span>Submitted</span></div>
          <div className="stat"><Num value={data.approved} /><span>Approved</span></div>
          <div className="stat"><Num value={data.avgScore} suffix="%" /><span>Average score</span></div>
        </div>
        <div className="charts-grid">
          <DonutChart
            title="Attendance breakdown"
            subtitle="All working days"
            centerLabel="Days"
            segments={[
              { label: 'Present', value: att.present || 0, color: COLORS.green },
              { label: 'Late', value: att.late || 0, color: COLORS.amber },
              { label: 'Missed', value: att.absent || 0, color: COLORS.red },
            ]}
          />
          <DonutChart
            title="Task status"
            subtitle="Assigned tasks"
            centerLabel="Tasks"
            segments={[
              { label: 'Approved', value: tks.approved || 0, color: COLORS.green },
              { label: 'Pending review', value: tks.submitted || 0, color: COLORS.amber },
              { label: 'Resubmit', value: tks.resubmit || 0, color: COLORS.red },
              { label: 'Not submitted', value: tks.notSubmitted || 0, color: COLORS.slate },
            ]}
          />
        </div>
        <div className="card">
          <h3>Course progress</h3>
          <p className="muted">Approved tasks out of tasks assigned</p>
          <Bar value={data.progress} />
          <p style={{ marginBottom: 0 }}>{data.progress}% complete</p>
        </div>
        <p><Link to="/attendance">Mark today's attendance</Link></p>
      </>
    );
  }

  const cards = [...STAFF];
  if (user.role === 'admin') cards.splice(1, 0, ['trainers', 'Trainers', '/trainers'], ['domains', 'Domains', '/domains']);
  const ch = data.charts || {};
  const att = ch.attendance || {};
  const subs = ch.submissions || {};
  const lvs = ch.leaves || {};
  const dbs = ch.doubts || {};
  const byDomain = ch.byDomain || [];

  return (
    <>
      <PageHead title="Dashboard" sub={user.role === 'admin' ? 'Whole platform' : 'Your assigned trainees'}>
        <NotificationBell />
      </PageHead>
      <div className="stats">
        {cards.map(([k, label, to, warn]) => (
          <Link key={k} to={to} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className={'stat' + (warn && data[k] > 0 ? ' warn' : '')}><Num value={data[k]} /><span>{label}</span></div>
          </Link>
        ))}
      </div>
      <div className="charts-grid">
        <DonutChart
          title="Today's attendance"
          subtitle="Active trainees"
          centerLabel="Trainees"
          segments={[
            { label: 'Present', value: att.present || 0, color: COLORS.green },
            { label: 'Late', value: att.late || 0, color: COLORS.amber },
            { label: 'On leave', value: att.onLeave || 0, color: COLORS.violet },
            { label: 'Absent', value: att.absent || 0, color: COLORS.red },
          ]}
        />
        <DonutChart
          title="Task submissions"
          subtitle="Across assigned tasks"
          centerLabel="Total"
          segments={[
            { label: 'Approved', value: subs.approved || 0, color: COLORS.green },
            { label: 'Pending review', value: subs.submitted || 0, color: COLORS.amber },
            { label: 'Resubmit', value: subs.resubmit || 0, color: COLORS.red },
            { label: 'Not submitted', value: subs.notSubmitted || 0, color: COLORS.slate },
          ]}
        />
        <DonutChart
          title="Leave requests"
          subtitle="All requests"
          centerLabel="Requests"
          segments={[
            { label: 'Approved', value: lvs.approved || 0, color: COLORS.green },
            { label: 'Pending', value: lvs.pending || 0, color: COLORS.amber },
            { label: 'Rejected', value: lvs.rejected || 0, color: COLORS.red },
          ]}
        />
        <DonutChart
          title="Trainee queries"
          subtitle="Open vs answered"
          centerLabel="Queries"
          segments={[
            { label: 'Answered', value: dbs.answered || 0, color: COLORS.green },
            { label: 'Open', value: dbs.open || 0, color: COLORS.amber },
          ]}
        />
        {byDomain.length > 0 && (
          <DonutChart
            title="Trainees by domain"
            subtitle="Active distribution"
            centerLabel="Trainees"
            segments={byDomain.map((d, i) => ({
              label: d.label,
              value: d.value,
              color: COLORS.domain[i % COLORS.domain.length],
            }))}
          />
        )}
      </div>
    </>
  );
}
