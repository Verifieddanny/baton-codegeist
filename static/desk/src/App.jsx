import { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { RunningShoesIcon, InboxIcon, UserSearch01Icon } from '@hugeicons/core-free-icons';
import { call, getContext } from './api.js';
import { BatonMark } from './illustrations/index.jsx';
import HandOver from './components/HandOver.jsx';
import LeftToMe from './components/LeftToMe.jsx';
import WhoKnows from './components/WhoKnows.jsx';
import Trail from './components/Trail.jsx';
import { Loading, ErrorNote } from './components/bits.jsx';

export default function App() {
  const [ctx, setCtx] = useState(null);
  useEffect(() => {
    getContext().then(setCtx).catch(() => setCtx({ moduleKey: 'baton-desk' }));
  }, []);
  if (!ctx) return <Loading label="Lacing up…" />;
  if (ctx.moduleKey === 'baton-trail') return <Trail issueKey={ctx.extension?.issue?.key} />;
  return <Desk />;
}

const TABS = [
  { id: 'handover', label: 'Hand over', icon: RunningShoesIcon },
  { id: 'inbox', label: 'Left to me', icon: InboxIcon },
  { id: 'who', label: 'Who knows', icon: UserSearch01Icon },
];

function Desk() {
  const [tab, setTab] = useState('handover');
  const [boot, setBoot] = useState(null);
  const [error, setError] = useState(null);

  const load = () => call('bootstrap').then(setBoot).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const inheritedCount = boot?.inherited?.reduce((n, p) => n + p.items.length, 0) || 0;

  return (
    <div className="desk">
      <header className="masthead">
        <div className="brand">
          <BatonMark />
          Baton
          <small>handovers that don't drop context</small>
        </div>
        <nav className="tabs" role="tablist" aria-label="Baton sections">
          {TABS.map((t) => (
            <button key={t.id} role="tab" className="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
              <HugeiconsIcon icon={t.icon} size={16} strokeWidth={2} />
              {t.label}
              {t.id === 'inbox' && inheritedCount > 0 && <span className="count">{inheritedCount}</span>}
            </button>
          ))}
        </nav>
      </header>

      {error && <ErrorNote message={error} />}
      {!boot && !error && <Loading label="Opening the desk…" />}
      {boot && tab === 'handover' && <HandOver boot={boot} onChanged={load} />}
      {boot && tab === 'inbox' && <LeftToMe packs={boot.inherited} />}
      {boot && tab === 'who' && <WhoKnows />}
    </div>
  );
}
