import { useEffect, useRef } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { BubbleChatQuestionIcon, File02Icon } from '@hugeicons/core-free-icons';
import gsap from 'gsap';
import { openUrl } from '../api.js';
import { Inbox } from '../illustrations/index.jsx';
import { LEVELS, Avatar, fmtDate, firstName } from './bits.jsx';

export default function LeftToMe({ packs = [] }) {
  const root = useRef(null);
  useEffect(() => {
    const ctx = gsap.context(() => gsap.from('.inherit', { y: 16, opacity: 0, stagger: 0.08, duration: 0.5, ease: 'power3.out' }), root);
    return () => ctx.revert();
  }, [packs]);

  if (!packs.length)
    return (
      <div className="empty">
        <Inbox />
        <div>
          <h3>Nothing has been left to you.</h3>
          <p>When a teammate passes you the baton, their notes, open questions and the reason it matters will land here.</p>
        </div>
      </div>
    );

  return (
    <div ref={root}>
      <h3 className="section-title">
        Left to you <span className="hint">read the note before you touch the issue</span>
      </h3>
      {packs.map((p) => (
        <section className="inherit" key={p.id}>
          <div className="inherit-head">
            <Avatar person={p.from} />
            <div>
              <h3>From {p.from.displayName}</h3>
              <small>
                away {fmtDate(p.window?.from)} to {p.window?.until ? fmtDate(p.window.until) : 'for good'} · passed {fmtDate(p.passedAt)}
              </small>
            </div>
            {p.page && (
              <button className="btn ghost small" style={{ marginLeft: 'auto' }} onClick={() => openUrl(p.page)}>
                <HugeiconsIcon icon={File02Icon} size={15} /> Handover page
              </button>
            )}
          </div>
          {p.items.map((it) => (
            <article className="item" key={it.key} style={{ '--lvl': LEVELS[it.risk]?.color }}>
              <div className="item-top">
                <a className="key" href={it.url} onClick={(e) => { e.preventDefault(); openUrl(it.url); }}>{it.key}</a>
                <span className="pill">{LEVELS[it.risk]?.label}</span>
              </div>
              <h3>{it.summary}</h3>
              {it.questions?.map((q, i) => (
                <div className="question" key={i}>
                  <HugeiconsIcon icon={BubbleChatQuestionIcon} size={17} />
                  <span><b>{q.from?.displayName}</b> is still waiting: “{q.excerpt}”</span>
                </div>
              ))}
              <NoteSections note={it.note} from={p.from} />
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}

export function NoteSections({ note = [], from }) {
  const word = `A word from ${from?.displayName}`;
  return (
    <div className="note-sections">
      {note.map((s) =>
        s.h === word || s.h.startsWith('A word from') ? (
          <div className="sec word" key={s.h}>“{s.t}” <span style={{ fontSize: 16 }}>— {firstName(from) || s.h.replace('A word from ', '')}</span></div>
        ) : (
          <div className="sec" key={s.h}><b>{s.h}:</b> {s.t}</div>
        ),
      )}
    </div>
  );
}
