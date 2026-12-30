import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import { useAosTagging, useShellMotion } from '../hooks/useMotion';

const NAV = {
  admin: [
    ['/', 'Dashboard'], ['/domains', 'Domains'], ['/trainees', 'Trainees'], ['/trainers', 'Trainers'],
    ['/attendance', 'Attendance'], ['/tasks', 'Tasks'], ['/reviews', 'Pending reviews'], ['/reports', 'Reports & documents'],
    ['/analytics', 'Performance'], ['/leaves', 'Leave requests'], ['/doubts', 'Trainee queries'],
    ['/notifications', 'Notifications'], ['/profile', 'My profile'], ['/settings', 'System settings'],
  ],
  trainer: [
    ['/', 'Dashboard'], ['/trainees', 'My trainees'], ['/attendance', 'Attendance'], ['/tasks', 'Tasks'],
    ['/reviews', 'Pending reviews'], ['/reports', 'Reports & documents'], ['/analytics', 'Performance'],
    ['/leaves', 'Leave requests'], ['/doubts', 'Trainee queries'], ['/notifications', 'Announcements'], ['/profile', 'My profile'],
  ],
  trainee: [
    ['/', 'Dashboard'], ['/attendance', 'Attendance'], ['/tasks', 'My tasks'], ['/submissions', 'Submissions & feedback'],
    ['/doubts', 'Ask a doubt'], ['/leaves', 'Leave'], ['/notifications', 'Announcements'], ['/profile', 'My profile'],
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const sidebarRef = useRef(null);
  const mainRef = useRef(null);
  useShellMotion(sidebarRef, mainRef);
  useAosTagging(mainRef);
  return (
    <div className="shell">
      <aside ref={sidebarRef} className={'sidebar' + (open ? ' open' : '')}>
        <div className="brand-plate"><Logo size="sm" /><small>Attendance · Training · System</small></div>
        <nav onClick={() => setOpen(false)}>
          {NAV[user.role].map(([to, label], i) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}><i>{String(i + 1).padStart(2, '0')}</i>{label}</NavLink>
          ))}
        </nav>
        <div className="me">
          <NavLink to="/profile" className="me-link" onClick={() => setOpen(false)}>
            <strong>{user.name}</strong>
            <span>{user.role} · Edit profile</span>
          </NavLink>
          <button onClick={() => { logout(); nav('/login'); }}>Sign out</button>
        </div>
      </aside>
      <main ref={mainRef}>
        <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Menu">☰ Menu</button>
        <Outlet />
      </main>
    </div>
  );
}
