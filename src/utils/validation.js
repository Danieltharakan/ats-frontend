export const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91', name: 'India' },
  { code: '+1', label: 'US +1', name: 'United States / Canada' },
  { code: '+44', label: 'UK +44', name: 'United Kingdom' },
  { code: '+971', label: 'AE +971', name: 'UAE' },
  { code: '+966', label: 'SA +966', name: 'Saudi Arabia' },
  { code: '+974', label: 'QA +974', name: 'Qatar' },
  { code: '+968', label: 'OM +968', name: 'Oman' },
  { code: '+965', label: 'KW +965', name: 'Kuwait' },
  { code: '+973', label: 'BH +973', name: 'Bahrain' },
  { code: '+65', label: 'SG +65', name: 'Singapore' },
  { code: '+60', label: 'MY +60', name: 'Malaysia' },
  { code: '+61', label: 'AU +61', name: 'Australia' },
  { code: '+64', label: 'NZ +64', name: 'New Zealand' },
  { code: '+49', label: 'DE +49', name: 'Germany' },
  { code: '+33', label: 'FR +33', name: 'France' },
  { code: '+81', label: 'JP +81', name: 'Japan' },
  { code: '+94', label: 'LK +94', name: 'Sri Lanka' },
  { code: '+880', label: 'BD +880', name: 'Bangladesh' },
  { code: '+977', label: 'NP +977', name: 'Nepal' },
  { code: '+92', label: 'PK +92', name: 'Pakistan' },
];

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const NAME_RE = /^[A-Za-z][A-Za-z\s.'-]*$/;
export const PHONE_DIGITS_RE = /^\d{10}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const MAX_UPLOAD_FILES = 8;
export const MAX_FILE_SIZE_MB = 25;

export const todayISO = () => {
  const d = new Date();
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
};

// Splits stored phone like "+91 9876543210" into { countryCode, phone }
export const splitPhone = (raw = '') => {
  const s = String(raw || '').trim();
  const m = s.match(/^(\+\d{1,4})\s*(.*)$/);
  if (m) return { countryCode: m[1], phone: m[2].replace(/\D/g, '').slice(0, 10) };
  return { countryCode: '+91', phone: s.replace(/\D/g, '').slice(0, 10) };
};

export const onlyDigits10 = (v) => String(v || '').replace(/\D/g, '').slice(0, 10);

export const validateEmail = (v) => {
  const s = String(v || '').trim();
  if (!s) return 'Email is required';
  if (!EMAIL_RE.test(s)) return 'Enter a valid email address';
  if (s.length > 120) return 'Email must be 120 characters or fewer';
  return '';
};

export const validatePassword = (v, { required = true, label = 'Password' } = {}) => {
  if (!v) return required ? `${label} is required` : '';
  if (v.length < 6) return `${label} must be at least 6 characters`;
  if (v.length > 64) return `${label} must be 64 characters or fewer`;
  return '';
};

export const validatePersonName = (v) => {
  const s = String(v || '').trim();
  if (!s) return 'Full name is required';
  if (s.length < 2) return 'Full name must be at least 2 characters';
  if (s.length > 80) return 'Full name must be 80 characters or fewer';
  if (!NAME_RE.test(s)) return 'Use only letters, spaces, dots, hyphens, and apostrophes';
  return '';
};

export const validatePhone = (countryCode, digits) => {
  const cc = String(countryCode || '').trim();
  const d = String(digits || '').trim();
  if (!/^\+\d{1,4}$/.test(cc)) return 'Select a valid country code';
  if (!d) return 'Mobile number is required';
  if (!/^\d+$/.test(d)) return 'Mobile number must contain digits only';
  if (d.length !== 10) return 'Mobile number must be exactly 10 digits';
  return '';
};

export const validateDomainName = (v) => {
  const s = String(v || '').trim();
  if (!s) return 'Domain name is required';
  if (s.length < 2) return 'Domain name must be at least 2 characters';
  if (s.length > 60) return 'Domain name must be 60 characters or fewer';
  if (!/[A-Za-z]/.test(s)) return 'Domain name must contain letters';
  return '';
};

export const validateFiles = (files) => {
  if (!files || !files.length) return '';
  if (files.length > MAX_UPLOAD_FILES) return `You can attach up to ${MAX_UPLOAD_FILES} files`;
  const big = files.find((f) => f.size > MAX_FILE_SIZE_MB * 1024 * 1024);
  if (big) return `"${big.name}" exceeds the ${MAX_FILE_SIZE_MB} MB limit`;
  return '';
};

export const serverFieldErrors = (err) => err?.response?.data?.errors || {};

export const hasErrors = (obj) => Object.values(obj).some(Boolean);
