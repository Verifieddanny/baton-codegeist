import { useEffect, useMemo, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowTurnBackwardIcon, Alert02Icon, BubbleChatQuestionIcon, Clock01Icon, UserGroupIcon,
  Note01Icon, Agreement01Icon, File02Icon, CheckmarkCircle02Icon, SparklesIcon,
} from '@hugeicons/core-free-icons';
import gsap from 'gsap';
import { call, openUrl, openRovo, inForge } from '../api.js';
import { EmptyLane, PassedStamp } from '../illustrations/index.jsx';
import { LEVELS, Avatar, Loading, ErrorNote, fmtDate, firstName } from './bits.jsx';
import PersonPicker from './PersonPicker.jsx';

export default function PackView({ pack, me, onBack, onUpdated }) {
  const passed = pack.status === 'passed';
  const [assign, setAssign] = useState(() => Object.fromEntries(pack.items.map((i) => [i.key, i.successor || null])));
  const [include, setInclude] = useState(() => Object.fromEntries(pack.items.map((i) => [i.key, true])));
  const [notes, setNotes] = useState(pack.notes || {});
  const [openNote, setOpenNote] = useState({});
  const [spaces, setSpaces] = useState(null);
  const [spaceId, setSpaceId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const root = useRef(null);

  useEffect(() => {
    call('listSpaces').then(setSpaces).catch(() => setSpaces([]));
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.stat', { y: 12, opacity: 0, stagger: 0.05, duration: 0.45, ease: 'power2.out' });
      gsap.from('.item', { y: 18, opacity: 0, stagger: 0.06, duration: 0.5, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });
      gsap.utils.toArray('.stat b').forEach((el) => {
        const end = Number(el.dataset.n || 0);
        const o = { v: 0 };
        gsap.to(o, { v: end, duration: 0.8, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)) });
      });
      gsap.from('.stamp', { scale: 2.4, opacity: 0, rotate: -24, duration: 0.55, ease: 'back.out(2.2)' });
    }, root);
    return () => ctx.revert();
  }, [pack.id, pack.status]);

  const lanes = useMemo(
    () => ['critical', 'watch', 'calm'].map((lvl) => ({ lvl, items: pack.items.filter((i) => i.risk.level === lvl) })).filter((l) => l.items.length),
    [pack],
  );

  const relay = useMemo(() => {
    const m = new Map();
    for (const it of pack.items) {
      const p = assign[it.key];
      if (!include[it.key] || !p) continue;
      const e = m.get(p.accountId) || { ...p, keys: [] };
      e.keys.push(it.key);
      m.set(p.accountId, e);
    }
    return [...m.values()].sort((a, b) => b.keys.length - a.keys.length);
  }, [assign, include, pack]);
  const readyCount = relay.reduce((n, r) => n + r.keys.length, 0);
  const maxLoad = Math.max(1, ...relay.map((r) => r.keys.length));

  async function pass() {
    setBusy(true);
    setError(null);
    try {
      const assignments = Object.fromEntries(pack.items.map((i) => [i.key, include[i.key] ? assign[i.key]?.accountId || null : null]));
      const next = await call('passBaton', { id: pack.id, assignments, notes, spaceId: spaceId || undefined });
      onUpdated(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (busy) return <Loading label="Passing the baton…" sub="Reassigning, leaving handover notes and writing the Confluence page." />;

  const s = pack.stats;
  const away = pack.window?.until ? `away ${fmtDate(pack.window.from)} to ${fmtDate(pack.window.until)}` : 'leaving';

  return (
    <div ref={root}>
      {error && <ErrorNote message={error} />}

      {passed && <Result pack={pack} />}

      <div className="pack-head">
        <div>
          <div className="eyebrow">
            <Avatar person={pack.owner} size="sm" /> {pack.owner.displayName} · {away}
          </div>
          <h2>{passed ? 'The handover, as passed' : `${pack.owner.accountId === me.accountId ? 'Your' : `${firstName(pack.owner)}'s`} handover pack`}</h2>
        </div>
        <div className="row">
          {inForge && !passed && (
            <button className="btn ghost small" onClick={() => openRovo(`Walk me through handover pack ${pack.id} and what to hand over first.`)}>
              <HugeiconsIcon icon={SparklesIcon} size={15} /> Ask Baton in Rovo
            </button>
          )}
          <button className="btn ghost small" onClick={onBack}>
            <HugeiconsIcon icon={ArrowTurnBackwardIcon} size={15} /> Back to the desk
          </button>
        </div>
      </div>

      <div className="stats">
        <Stat n={s.open} label="open items" icon={File02Icon} />
        <Stat n={s.critical} label="to hand over first" icon={Alert02Icon} hot={s.critical > 0} />
        <Stat n={s.unanswered} label="unanswered questions" icon={BubbleChatQuestionIcon} hot={s.unanswered > 0} />
        <Stat n={s.dueWhileAway} label="due while away" icon={Clock01Icon} />
        <Stat n={s.orphans} label="nobody obvious" icon={UserGroupIcon} hot={s.orphans > 0} />
      </div>

      <div className="pack-grid">
        <div>
          {lanes.map(({ lvl, items }) => (
            <section className="lane" key={lvl}>
              <h3 className="lane-head">
                <span className="dot" style={{ background: LEVELS[lvl].color }} />
                {LEVELS[lvl].label}
                <small>{items.length} item{items.length > 1 ? 's' : ''}</small>
              </h3>
              {items.map((it) => (
                <ItemCard
                  key={it.key}
                  it={it}
                  passed={passed}
                  result={pack.results?.find((r) => r.key === it.key)}
                  chosen={assign[it.key]}
                  onChoose={(p) => setAssign((a) => ({ ...a, [it.key]: p }))}
                  included={include[it.key]}
                  onInclude={(v) => setInclude((x) => ({ ...x, [it.key]: v }))}
                  note={notes[it.key] || ''}
                  noteOpen={openNote[it.key] || !!notes[it.key]}
                  onToggleNote={() => setOpenNote((o) => ({ ...o, [it.key]: !o[it.key] }))}
                  onNote={(t) => setNotes((n) => ({ ...n, [it.key]: t }))}
                  owner={pack.owner}
                />
              ))}
            </section>
          ))}
          {!pack.items.length && (
            <div className="empty">
              <EmptyLane />
              <div>
                <h3>Nothing open. Enjoy the time off.</h3>
                <p>{firstName(pack.owner)} has no open Jira issues assigned, so there is nothing to hand over.</p>
              </div>
            </div>
          )}
        </div>

        <aside className="rail">
          <div className="panel">
            <h4>The relay</h4>
            <div className="relay">
              {relay.map((r) => (
                <div className="runner" key={r.accountId}>
                  <Avatar person={r} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>{r.displayName}</b> <small>{r.keys.length} item{r.keys.length > 1 ? 's' : ''}{pack.load?.[r.accountId] != null ? ` · ${pack.load[r.accountId]} already open` : ''}</small>
                    <div className="bar"><span style={{ width: `${(r.keys.length / maxLoad) * 100}%` }} /></div>
                  </div>
                </div>
              ))}
              {!relay.length && <span style={{ color: 'var(--b-ink-3)' }}>Choose who takes what.</span>}
            </div>
          </div>

          {!passed && (
            <div className="panel">
              <h4>Leave a record</h4>
              <div className="spaces" role="radiogroup" aria-label="Publish a Confluence handover page">
                {!spaces && <span className="fineprint">Loading Confluence spaces…</span>}
                {spaces && !spaces.length && <span className="fineprint">Confluence isn’t connected, so no page will be published.</span>}
                {spaces?.length > 0 && (
                  <>
                    <button className="cand" role="radio" aria-pressed={!spaceId} aria-checked={!spaceId} onClick={() => setSpaceId('')}>
                      No page
                    </button>
                    {spaces.map((sp) => (
                      <button key={sp.id} className="cand" role="radio" aria-pressed={spaceId === sp.id} aria-checked={spaceId === sp.id} onClick={() => setSpaceId(sp.id)}>
                        <HugeiconsIcon icon={File02Icon} size={14} style={{ marginLeft: 6 }} /> {sp.name}
                      </button>
                    ))}
                  </>
                )}
              </div>
              <p className="fineprint">Each new owner gets the issue, a handover comment that @mentions them, and your note.</p>
              <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={pass} disabled={!readyCount}>
                <HugeiconsIcon icon={Agreement01Icon} size={18} /> Pass the baton ({readyCount})
              </button>
            </div>
          )}

          {pack.elsewhere?.length > 0 && (
            <div className="panel">
              <h4>Reply before you go</h4>
              <div className="elsewhere">
                {pack.elsewhere.flatMap((m) =>
                  m.questions.map((q, i) => (
                    <div key={m.key + i}>
                      <a href={`${pack.site}/browse/${m.key}`} onClick={(e) => { e.preventDefault(); openUrl(`${pack.site}/browse/${m.key}`); }}>{m.key}</a>{' '}
                      <span style={{ color: 'var(--b-ink-2)' }}>{q.from?.displayName}: “{q.excerpt}”</span>
                    </div>
                  )),
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Stat({ n, label, icon, hot }) {
  return (
    <div className={`stat ${hot ? 'hot' : ''}`}>
      <i><HugeiconsIcon icon={icon} size={17} /></i>
      <b data-n={n}>{n}</b>
      <span>{label}</span>
    </div>
  );
}

function ItemCard({ it, passed, result, chosen, onChoose, included, onInclude, note, noteOpen, onToggleNote, onNote, owner }) {
  const lvl = LEVELS[it.risk.level];
  const cands = it.candidates || [];
  const chosenIsCandidate = chosen && cands.some((c) => c.accountId === chosen.accountId);
  return (
    <article className={`item ${included ? '' : 'off'}`} style={{ '--lvl': lvl.color }}>
      <div className="item-top">
        <a className="key" href={it.url} onClick={(e) => { e.preventDefault(); openUrl(it.url); }}>{it.key}</a>
        <span>{it.type}</span>
        <span className="pill">{it.status}</span>
        {it.dueDate && <span className="pill">due {fmtDate(it.dueDate)}</span>}
        <span className="score" title={`Risk ${it.risk.score}/100`}>
          <span className="meter"><span style={{ width: `${it.risk.score}%` }} /></span>
          {it.risk.score}
        </span>
      </div>
      <h3>{it.summary}</h3>
      <div className="reasons">
        {it.risk.reasons.map((r) => (
          <span className="reason" key={r.why}>{r.why}</span>
        ))}
      </div>
      {it.risk.questions.map((q) => (
        <div className="question" key={q.commentId}>
          <HugeiconsIcon icon={BubbleChatQuestionIcon} size={17} />
          <span><b>{q.from?.displayName}</b> is waiting: “{q.excerpt}”</span>
        </div>
      ))}

      {passed ? (
        <div className="handover-row">
          <span className="to">{result?.status === 'passed' ? 'Passed to' : 'Not passed'}</span>
          {result?.status === 'passed' ? <b>{result.to}</b> : <span style={{ color: 'var(--b-ink-3)' }}>{result?.reason || 'Skipped'}</span>}
        </div>
      ) : (
        <div className="handover-row">
          <span className="to">Pass to</span>
          {cands.length ? (
            <div className="cands">
              {cands.slice(0, 3).map((c) => (
                <button key={c.accountId} className="cand" aria-pressed={chosen?.accountId === c.accountId} onClick={() => onChoose(c)} title={signalText(c)}>
                  <Avatar person={c} size="sm" /> {c.displayName.split(' ')[0]} <small>{signalShort(c)}</small>
                </button>
              ))}
              <PersonPicker compact value={chosenIsCandidate ? null : chosen} onChange={onChoose} />
            </div>
          ) : (
            <div className="orphan">
              <EmptyLane />
              <span>Nobody else has touched this.</span>
              <PersonPicker compact value={chosen} onChange={onChoose} />
            </div>
          )}
          <button className="note-toggle" onClick={onToggleNote}>
            <HugeiconsIcon icon={Note01Icon} size={15} /> {note ? 'Your note' : 'Add a note'}
          </button>
          <label className="include">
            <input type="checkbox" checked={included} onChange={(e) => onInclude(e.target.checked)} /> include
          </label>
        </div>
      )}
      {!passed && noteOpen && (
        <textarea
          className="handnote"
          value={note}
          onChange={(e) => onNote(e.target.value)}
          placeholder={`A word from ${firstName(owner)}: the thing only you know…`}
          aria-label={`Personal handover note for ${it.key}`}
        />
      )}
    </article>
  );
}

const signalText = (c) =>
  Object.entries(c.signals || {})
    .map(([k, v]) => `${v} ${k}`)
    .join(', ');
const signalShort = (c) => {
  const s = c.signals || {};
  if (s.comments) return `${s.comments} comment${s.comments > 1 ? 's' : ''}`;
  if (s.edits) return `${s.edits} edit${s.edits > 1 ? 's' : ''}`;
  if (s.reported) return 'reporter';
  return 'watching';
};

function Result({ pack }) {
  const passed = pack.results?.filter((r) => r.status === 'passed') || [];
  const people = [...new Set(passed.map((r) => r.to))];
  return (
    <section className="result">
      <PassedStamp className="stamp" />
      <h2>{passed.length} item{passed.length === 1 ? '' : 's'} handed over.</h2>
      <p>
        {people.length ? `${people.join(', ')} ${people.length > 1 ? 'have' : 'has'} the baton now. ` : ''}
        Every issue carries a handover note, and Baton keeps the trail on each issue.
      </p>
      <div className="row" style={{ justifyContent: 'center' }}>
        {pack.page?.url && (
          <button className="btn small" onClick={() => openUrl(pack.page.url)}>
            <HugeiconsIcon icon={File02Icon} size={15} /> Open the Confluence page
          </button>
        )}
        {pack.page?.error && <span className="pill">Page not published: {pack.page.error.slice(0, 80)}</span>}
        <span className="pill"><HugeiconsIcon icon={CheckmarkCircle02Icon} size={13} style={{ verticalAlign: '-2px' }} /> {pack.results?.filter((r) => r.status !== 'passed').length || 0} left with you</span>
      </div>
      {pack.results?.some((r) => r.status === 'failed') && (
        <ul className="fineprint" style={{ textAlign: 'left', maxWidth: 640, margin: '14px auto 0' }}>
          {pack.results.filter((r) => r.status === 'failed').map((r) => (
            <li key={r.key}><b>{r.key}</b> didn’t go through: {String(r.reason).slice(0, 160)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
