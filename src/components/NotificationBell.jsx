import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { fmtDate } from '../api';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      setItems(Array.isArray(data) ? data : []);
    } catch {
      // Keep UI quiet on transient fetch failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const unread = items.filter((n) => !n.read);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) load();
  };

  const markRead = async (n) => {
    if (n.read) return;
    setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
    try {
      await api.put(`/notifications/${n._id}/read`);
    } catch {
      load();
    }
  };

  const markAllRead = async () => {
    const toMark = unread.map((n) => n._id);
    if (!toMark.length) return;
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    try {
      await Promise.all(toMark.map((id) => api.put(`/notifications/${id}/read`)));
    } catch {
      load();
    }
  };

  const recent = items.slice(0, 6);

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className={'notif-btn' + (open ? ' open' : '')}
        onClick={toggle}
        aria-label={`Notifications${unread.length ? ` (${unread.length} unread)` : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        title="Notifications"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread.length > 0 && (
          <span className="notif-count">{unread.length > 99 ? '99+' : unread.length}</span>
        )}
      </button>

      {open && (
        <div className="notif-panel" role="menu" aria-label="Recent notifications">
          <div className="notif-head">
            <div>
              <strong>Notifications</strong>
              {unread.length > 0 && <span className="notif-sub">{unread.length} unread</span>}
            </div>
            {unread.length > 0 && (
              <button type="button" className="notif-mark" onClick={markAllRead}>Mark all read</button>
            )}
          </div>
          <div className="notif-list">
            {loading && !items.length ? (
              <div className="notif-empty">Loading…</div>
            ) : !recent.length ? (
              <div className="notif-empty">No notifications yet.</div>
            ) : (
              recent.map((n) => (
                <button
                  type="button"
                  key={n._id}
                  className={'notif-item' + (!n.read ? ' unread' : '')}
                  onClick={() => markRead(n)}
                >
                  <span className="notif-dot" aria-hidden="true" />
                  <div className="notif-body">
                    <div className="notif-title">{n.title}</div>
                    <div className="notif-msg">{n.message}</div>
                    <div className="notif-meta">
                      {n.sender?.name ? `${n.sender.name} · ` : ''}{fmtDate(n.createdAt)}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="notif-foot">
            <Link to="/notifications" onClick={() => setOpen(false)}>View all notifications</Link>
          </div>
        </div>
      )}
    </div>
  );
}
