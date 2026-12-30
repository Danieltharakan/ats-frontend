import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api';
import { Alert, FieldError } from '../components/ui';
import Logo from '../components/Logo';
import { reduced } from '../hooks/useMotion';
import { hasErrors, serverFieldErrors, validateEmail, validatePassword } from '../utils/validation';

const STEPS = [['Check in', 'Mark attendance every training day'], ['Submit', 'Upload tasks, reports and files'], ['Get reviewed', 'Scores and feedback from your trainer'], ['Progress', 'Track your course, placement ready']];

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const root = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (reduced() || !root.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.hero-logo', { opacity: 0, scale: 0.9, y: 24, duration: 0.9 })
        .from('.hero-title', { opacity: 0, y: 28, duration: 0.7 }, '-=0.4')
        .from('.hero-sub', { opacity: 0, y: 20, duration: 0.6 }, '-=0.4')
        .from('.hero-steps li', { opacity: 0, x: -20, duration: 0.45, stagger: 0.1 }, '-=0.3')
        .from('.login-card', { opacity: 0, x: 40, duration: 0.8 }, 0.3)
        .from('.login-card .field, .login-card button', { opacity: 0, y: 14, duration: 0.4, stagger: 0.08 }, '-=0.4');
    }, root);
    return () => ctx.revert();
  }, []);

  if (user) return <Navigate to="/" replace />;

  const validate = (nextEmail = email, nextPassword = password) => ({
    email: validateEmail(nextEmail),
    password: validatePassword(nextPassword),
  });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setFields(errs);
    setError('');
    if (hasErrors(errs)) return;
    setBusy(true);
    try {
      await login(email.trim(), password);
      nav('/');
    } catch (err) {
      const sErr = serverFieldErrors(err);
      if (Object.keys(sErr).length) setFields(sErr);
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login" ref={root}>
      <section className="login-art">
        <Logo size="xl" className="hero-logo" />
        <h2 className="hero-title">Code the future. <em>Log every step.</em></h2>
        <ol className="hero-steps">{STEPS.map(([t, d], i) => <li key={t}><b>{String(i + 1).padStart(2, '0')}</b><div><strong>{t}</strong><span>{d}</span></div></li>)}</ol>
        <small className="hero-foot">info@avenorr.com · +91 90726 97989</small>
      </section>
      <section className="login-form">
        <form className="login-card" onSubmit={submit} noValidate>
          <span className="eyebrow">Avenorr InfoTech</span>
          <h1>Sign in</h1>
          <p className="muted" style={{ marginBottom: '1.25rem' }}>Admins, trainers and trainees use the same login.</p>
          <Alert>{error}</Alert>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (fields.email) setFields({ ...fields, email: '' }); if (error) setError(''); }}
              onBlur={() => setFields({ ...fields, email: validateEmail(email) })}
              aria-invalid={!!fields.email}
              autoComplete="email"
              placeholder="name@company.com"
              autoFocus
            />
            <FieldError>{fields.email}</FieldError>
          </div>
          <div className="field">
            <label htmlFor="pw">Password</label>
            <input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); if (fields.password) setFields({ ...fields, password: '' }); if (error) setError(''); }}
              onBlur={() => setFields({ ...fields, password: validatePassword(password) })}
              aria-invalid={!!fields.password}
              autoComplete="current-password"
              placeholder="Minimum 6 characters"
            />
            <FieldError>{fields.password}</FieldError>
          </div>
          <button className="primary" style={{ width: '100%' }} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          {/* <p className="hint">Demo after seeding: admin@ats.com / admin123 · trainer@ats.com / trainer123 · rahul@ats.com / trainee123</p> */}
        </form>
      </section>
    </div>
  );
}
