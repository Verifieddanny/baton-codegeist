import { Jogger } from '../illustrations/index.jsx';

export const LEVELS = {
  critical: { label: 'Hand over first', color: 'var(--b-critical)' },
  watch: { label: 'Needs a clear note', color: 'var(--b-watch)' },
  calm: { label: 'Safe to park', color: 'var(--b-calm)' },
};

export function Loading({ label = 'Working…', sub }) {
  return (
    <div className="loading" role="status">
      <Jogger />
      <b>{label}</b>
      {sub && <span>{sub}</span>}
    </div>
  );
}

export function ErrorNote({ message }) {
  return (
    <div className="error" role="alert">
      <b>Something tripped:</b> {message}
    </div>
  );
}

export function Avatar({ person, size = '' }) {
  if (!person) return null;
  return person.avatarUrl ? (
    <img className={`avatar ${size}`} src={person.avatarUrl} alt="" />
  ) : (
    <span className={`avatar ${size}`} aria-hidden="true" />
  );
}

export const fmtDate = (d) =>
  d ? new Date(`${d.length === 10 ? `${d}T12:00:00` : d}`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '';

export const firstName = (p) => p?.displayName?.split(' ')[0] || '';
