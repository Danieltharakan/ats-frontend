import axios from 'axios';

const rawBase =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000' : 'https://ats-backend-wn6z.onrender.com');
const base = rawBase.replace(/\/+$/, '');
const api = axios.create({ baseURL: base + '/api' });

api.interceptors.request.use((c) => {
  const t = localStorage.getItem('ats_token');
  if (t) c.headers.Authorization = 'Bearer ' + t;
  return c;
});
api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401 && !location.pathname.startsWith('/login')) {
      localStorage.removeItem('ats_token');
      location.href = '/login';
    }
    return Promise.reject(e);
  }
);

export const fileUrl = (p) => base + p;
export const errMsg = (e) => e.response?.data?.message || e.message || 'Something went wrong';
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—');
export default api;
