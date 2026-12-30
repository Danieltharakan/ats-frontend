import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Domains from './pages/Domains';
import Users from './pages/Users';
import Attendance from './pages/Attendance';
import Tasks from './pages/Tasks';
import Reviews from './pages/Reviews';
import Submissions from './pages/Submissions';
import Analytics from './pages/Analytics';
import Leaves from './pages/Leaves';
import Doubts from './pages/Doubts';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import Profile from './pages/Profile';

function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <div className="empty">Loading…</div>;
  return user ? <Layout /> : <Navigate to="/login" replace />;
}
function Role({ roles, children }) {
  const { user } = useAuth();
  return roles.includes(user.role) ? children : <Navigate to="/" replace />;
}

export default function App() {
  const staff = ['admin', 'trainer'];
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected />}>
        <Route index element={<Dashboard />} />
        <Route path="domains" element={<Role roles={['admin']}><Domains /></Role>} />
        <Route path="trainees" element={<Role roles={staff}><Users role="trainee" /></Role>} />
        <Route path="trainers" element={<Role roles={['admin']}><Users role="trainer" /></Role>} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="reviews" element={<Role roles={staff}><Reviews pendingOnly /></Role>} />
        <Route path="reports" element={<Role roles={staff}><Reviews /></Role>} />
        <Route path="submissions" element={<Role roles={['trainee']}><Submissions /></Role>} />
        <Route path="analytics" element={<Role roles={staff}><Analytics /></Role>} />
        <Route path="leaves" element={<Leaves />} />
        <Route path="doubts" element={<Doubts />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Role roles={['admin']}><Settings /></Role>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
