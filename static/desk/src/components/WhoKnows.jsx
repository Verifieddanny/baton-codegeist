import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import gsap from 'gsap';
import { call, openUrl } from '../api.js';
import { Lookout } from '../illustrations/index.jsx';
import { Avatar, Loading, ErrorNote } from './bits.jsx';

const ROLE = { assignee: 'owned', reporter: 'reported', commenter: 'commented', editor: 'edited' };

export default function WhoKnows({ initial = '' }) {
  const [q, setQ] = useState(initial);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const root = useRef(null);

  async function search(e) {
    e?.preventDefault();
    if (!q.trim()) return;
    setBusy(true);
    setError(null);
    try {
      setRes(await call('whoKnows', { topic: q.trim() }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initial) search();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!res) return;
    const ctx = gsap.context(() => gsap.from('.person', { y: 14, opacity: 0, stagger: 0.06, duration: 0.45, ease: 'power3.out' }), root);
    return () => ctx.revert();
  }, [res]);

  return (
    <div ref={root}>
      <h3 className="section-title">
        Who knows about… <span className="hint">an issue key like PAY-214, or a topic like “refunds”</span>
      </h3>
      <form className="search" onSubmit={search}>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="PAY-214, refunds, the payout webhook…" aria-label="Issue key or topic" />
        <button className="btn" type="submit" disabled={!q.trim()}>
          <HugeiconsIcon icon={Search01Icon} size={17} /> Find them
        </button>
      </form>
      {error && <ErrorNote message={error} />}
      {busy && <Loading label="Asking around…" sub="Owners, reporters, commenters and editors across matching issues." />}
      {!busy && !res && (
        <div className="empty">
          <Lookout />
          <div>
            <h3>Before you ping the whole channel.</h3>
            <p>Baton reads who owned, reported, discussed and edited the matching issues, and ranks the people most likely to know.</p>
          </div>
        </div>
      )}
      {!busy && res && (
        <>
          <p className="fineprint" style={{ marginBottom: 12 }}>
            {res.people.length} people across {res.searched} issue{res.searched === 1 ? '' : 's'} about “{res.topic}”.
          </p>
          <div className="people">
            {res.people.map((p, i) => (
              <div className="person" key={p.accountId}>
                <span className="rank">{i + 1}</span>
                <div className="row" style={{ alignItems: 'center' }}>
                  <Avatar person={p} />
                  <b>{p.displayName}</b>
                </div>
                <div className="roles">
                  {Object.entries(p.roles || {}).map(([r, n]) => (
                    <span className="pill" key={r}>{ROLE[r] || r} {n}</span>
                  ))}
                </div>
                <div className="roles">
                  {(p.issues || []).slice(0, 5).map((k) => (
                    <a key={k} className="key" href="#" onClick={(e) => { e.preventDefault(); openUrl(`/browse/${k}`); }}>{k}</a>
                  ))}
                </div>
              </div>
            ))}
            {!res.people.length && <p>Nobody yet. Try a broader word.</p>}
          </div>
        </>
      )}
    </div>
  );
}
