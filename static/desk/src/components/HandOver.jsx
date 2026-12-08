import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight02Icon, Calendar03Icon } from '@hugeicons/core-free-icons';
import { call, linkedPackId } from '../api.js';
import { RelayHandoff } from '../illustrations/index.jsx';
import { Loading, ErrorNote, Avatar, fmtDate, firstName } from './bits.jsx';
import PersonPicker from './PersonPicker.jsx';
import PackView from './PackView.jsx';
import gsap from 'gsap';

const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (n, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return d;
};

function holidayWindow() {
  // The festive break: Dec 20 to Jan 5 of the coming season.
  const now = new Date();
  const year = now.getMonth() === 0 && now.getDate() < 6 ? now.getFullYear() - 1 : now.getFullYear();
  return { from: `${year}-12-20`, until: `${year + 1}-01-05` };
}

export default function HandOver({ boot, onChanged }) {
  const [who, setWho] = useState(boot.me);
  const [from, setFrom] = useState(iso(addDays(1)));
  const [until, setUntil] = useState(iso(addDays(15)));
  const [pack, setPack] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const heroRef = useRef(null);

  useEffect(() => {
    if (!heroRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero h1, .hero .lede, .hero .form > *', { y: 14, opacity: 0, stagger: 0.06, duration: 0.55, ease: 'power3.out', clearProps: 'transform' });
      gsap.from('.hero-art', { x: 40, opacity: 0, duration: 0.9, ease: 'power3.out' });
    }, heroRef);
    return () => ctx.revert();
  }, [pack]);

  useEffect(() => {
    linkedPackId().then((id) => id && openPack(decodeURIComponent(id)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function build() {
    setBusy(true);
    setError(null);
    try {
      setPack(await call('preparePack', { accountId: who.accountId, from, until }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function openPack(id) {
    setBusy(true);
    try {
      setPack(await call('getPack', { id }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (busy) return <Loading label={`Running through ${firstName(who)}'s work…`} sub="Open issues, links, due dates, unanswered @mentions and who else has touched each one." />;
  if (pack)
    return (
      <PackView
        pack={pack}
        me={boot.me}
        onBack={() => {
          setPack(null);
          onChanged?.();
        }}
        onUpdated={setPack}
      />
    );

  const isMe = who.accountId === boot.me.accountId;
  const quick = [
    { label: 'Festive break', ...holidayWindow() },
    { label: 'One week', from: iso(addDays(1)), until: iso(addDays(8)) },
    { label: 'Two weeks', from: iso(addDays(1)), until: iso(addDays(15)) },
    { label: 'Leaving for good', from: iso(addDays(1)), until: '' },
  ];

  return (
    <>
      {error && <ErrorNote message={error} />}
      <section className="hero" ref={heroRef}>
        <div>
          <h1>
            Going away? <em>Pass the baton</em>, not the problem.
          </h1>
          <p className="lede">
            Baton reads everything {isMe ? 'you own' : `${firstName(who)} owns`} in Jira, ranks what's risky to leave behind, finds who already
            knows each item, and hands it over with a proper note. Nothing changes until you say so.
          </p>
          <div className="form">
            <div className="field">
              <label>Who's going away</label>
              <PersonPicker value={who} onChange={setWho} me={boot.me} />
            </div>
            <div className="field">
              <label>
                <HugeiconsIcon icon={Calendar03Icon} size={13} style={{ verticalAlign: '-2px' }} /> Away from / back on
              </label>
              <div className="dates">
                <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="First day away" />
                <input className="input" type="date" value={until} onChange={(e) => setUntil(e.target.value)} aria-label="Back on" />
              </div>
              <div className="quick">
                {quick.map((q) => (
                  <button
                    key={q.label}
                    className="chip-btn"
                    onClick={() => {
                      setFrom(q.from);
                      setUntil(q.until);
                    }}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <button className="btn" onClick={build}>
                Build the handover pack <HugeiconsIcon icon={ArrowRight02Icon} size={18} />
              </button>
            </div>
          </div>
        </div>
        <RelayHandoff className="hero-art" />
      </section>

      {boot.recent?.length > 0 && (
        <section className="recent">
          <h3 className="section-title">
            Recent packs <span className="hint">pick up where you left off</span>
          </h3>
          <div className="recent-list">
            {boot.recent.map((p) => (
              <button key={p.id} className="recent-card" onClick={() => openPack(p.id)}>
                <div className="row" style={{ alignItems: 'center' }}>
                  <Avatar person={p.owner} />
                  <b>{p.owner.displayName}</b>
                  <span className="pill" style={{ marginLeft: 'auto' }}>{p.status === 'passed' ? 'Passed' : 'Draft'}</span>
                </div>
                <span style={{ color: 'var(--b-ink-2)', fontSize: 13 }}>
                  {fmtDate(p.window?.from)} to {p.window?.until ? fmtDate(p.window.until) : 'leaving'} · {p.stats.open} items · {p.stats.critical} urgent
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
