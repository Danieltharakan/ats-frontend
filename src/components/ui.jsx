import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-label={title} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

const LABELS = {
  submitted: 'Pending review', approved: 'Approved', resubmission_requested: 'Resubmit',
  present: 'Present', late: 'Late', absent: 'Absent', on_leave: 'On leave',
  pending: 'Pending', rejected: 'Rejected', open: 'Open', answered: 'Answered',
  active: 'Active', inactive: 'Inactive',
};
const TONE = {
  submitted: 'amber', approved: 'green', resubmission_requested: 'red', present: 'green', late: 'amber', absent: 'red',
  on_leave: 'blue', pending: 'amber', rejected: 'red', open: 'amber', answered: 'green', active: 'green', inactive: 'grey',
};
export const Badge = ({ s }) => <span className={'badge ' + (TONE[s] || 'grey')}>{LABELS[s] || s}</span>;

const today = () => new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).replace(/,/g, '');
export const PageHead = ({ title, sub, children }) => {
  const { user } = useAuth();
  return (
  <div className="page-head">
    <div>
      <span className="eyebrow">{user?.role} workspace · {today()}</span>
      <h1>{title}</h1>
      {sub && <p className="muted">{sub}</p>}
    </div>
    <div className="actions">{children}</div>
  </div>
  );
};

export const Empty = ({ children }) => <div className="empty">{children}</div>;
export const Loading = () => <div className="empty">Loading…</div>;
export const Alert = ({ children, tone = 'red' }) => (children ? <div className={'alert ' + tone}>{children}</div> : null);
export const FieldError = ({ children }) => (children ? <span className="field-error" role="alert">{children}</span> : null);
export const Bar = ({ value }) => (
  <div className="bar" title={value + '%'}><span style={{ width: Math.min(100, value) + '%' }} /></div>
);
export const Files = ({ files, fileUrl }) =>
  files?.length ? (
    <div className="files">
      {files.map((f) => (
        <a key={f.path} href={fileUrl(f.path)} target="_blank" rel="noreferrer" download>{f.name}</a>
      ))}
    </div>
  ) : null;
