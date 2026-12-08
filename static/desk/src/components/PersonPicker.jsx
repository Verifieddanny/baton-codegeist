import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import { call } from '../api.js';
import { Avatar } from './bits.jsx';

/** A small user search. `compact` renders as a chip-sized trigger. */
export default function PersonPicker({ value, onChange, me, compact = false, placeholder = 'Search people…' }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => call('searchUsers', { query: q }).then(setResults).catch(() => setResults([])), 220);
    return () => clearTimeout(t);
  }, [q, open]);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className="who" ref={ref}>
      {compact ? (
        <button className="cand" onClick={() => setOpen((o) => !o)} aria-pressed={!!value}>
          {value ? <Avatar person={value} size="sm" /> : <HugeiconsIcon icon={Search01Icon} size={14} style={{ margin: '0 2px 0 6px' }} />}
          {value ? value.displayName : 'Someone else…'}
        </button>
      ) : (
        <button className="who-pick" onClick={() => setOpen((o) => !o)}>
          <Avatar person={value} />
          <b>{value?.displayName}</b>
          {me && value?.accountId === me.accountId && <span className="pill">you</span>}
          <span style={{ marginLeft: 'auto', color: 'var(--b-ink-3)', fontSize: 12 }}>change</span>
        </button>
      )}
      {open && (
        <div className="who-list" role="listbox" style={compact ? { minWidth: 240 } : undefined}>
          <input className="input" autoFocus placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 6 }} />
          {results.map((p) => (
            <button
              key={p.accountId}
              role="option"
              onClick={() => {
                onChange(p);
                setOpen(false);
              }}
            >
              <Avatar person={p} size="sm" />
              {p.displayName}
            </button>
          ))}
          {!results.length && <div style={{ padding: 8, color: 'var(--b-ink-3)' }}>No one found yet.</div>}
        </div>
      )}
    </div>
  );
}
