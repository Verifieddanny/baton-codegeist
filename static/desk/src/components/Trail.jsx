import { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { BubbleChatQuestionIcon, UserSearch01Icon } from '@hugeicons/core-free-icons';
import { call } from '../api.js';
import { BatonMark } from '../illustrations/index.jsx';
import { LEVELS, Avatar, Loading, ErrorNote, fmtDate } from './bits.jsx';
import { NoteSections } from './LeftToMe.jsx';
import WhoKnows from './WhoKnows.jsx';

export default function Trail({ issueKey }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (!issueKey) return setError('No issue in context.');
    call('issueTrail', { issueKey }).then(setData).catch((e) => setError(e.message));
  }, [issueKey]);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <Loading label="Reading the trail…" />;
  if (asking) return <div className="trail"><WhoKnows initial={issueKey} /></div>;

  const events = [
    ...(data.trail || []).map((t) => ({ at: t.at, kind: 'baton', t })),
    ...(data.handoffs || []).map((h) => ({ at: h.at, kind: 'assign', h })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at));

  return (
    <div className="trail">
      <div className="holder">
        <Avatar person={data.assignee} />
        <div>
          <small style={{ color: 'var(--b-ink-3)' }}>Holding the baton</small>
          <div><b>{data.assignee?.displayName || 'Unassigned'}</b></div>
        </div>
      </div>

      {data.questions?.map((q) => (
        <div className="question" key={q.commentId}>
          <HugeiconsIcon icon={BubbleChatQuestionIcon} size={17} />
          <span><b>{q.from?.displayName}</b> is waiting: “{q.excerpt}”</span>
        </div>
      ))}

      {events.length ? (
        <ol className="timeline">
          {events.map((e, i) => (
            <li key={i}>
              <BatonMark className="mark" />
              <div>
                <div className="when">{fmtDate(e.at)}</div>
                {e.kind === 'baton' ? (
                  <div className="what">
                    <b>{e.t.from?.displayName}</b> passed the baton to <b>{e.t.to?.displayName}</b>
                    {e.t.until ? ` until ${fmtDate(e.t.until)}` : ''}{' '}
                    {LEVELS[e.t.risk] && <span className="pill">{LEVELS[e.t.risk].label}</span>}
                    <NoteSections note={e.t.note} from={e.t.from} />
                  </div>
                ) : (
                  <div className="what">
                    {e.h.by} assigned it {e.h.from ? `from ${e.h.from} ` : ''}to <b>{e.h.to || 'nobody'}</b>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="fineprint">No handovers yet. When someone passes the baton on {data.key}, their note shows up here.</p>
      )}

      <button className="btn ghost small" onClick={() => setAsking(true)}>
        <HugeiconsIcon icon={UserSearch01Icon} size={15} /> Who else knows this?
      </button>
    </div>
  );
}
