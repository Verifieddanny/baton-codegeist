// Devpost image gallery for Baton: 3:2 slides (1500×1000 CSS px, rendered at 1.6× by video/render/gallery.mjs).
// Open /gallery.html?n=2 to see one slide, /gallery.html for all of them stacked. Not part of the app.
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/instrument-sans';
import '@fontsource/caveat/500.css';
import '../styles.css';
import './gallery.css';
import { RelayHandoff, BatonMark, PassedStamp } from '../illustrations/index.jsx';

const STILLS = '/@fs/Users/danielnwachukwu/Code/Hackathons/codegeist-2026/video/stills/';
const Sunny = ({ className = '' }) => <RelayHandoff className={`char sunny ${className}`} viewBox="30 45 270 232" title="Sunny" />;
const Dash = ({ className = '' }) => <RelayHandoff className={`char dash ${className}`} viewBox="270 55 220 222" title="Dash" />;

// a floating browser window holding a real screenshot of the app
function Win({ src, url = 'Jira  ›  Apps  ›  Baton', x, y, w, rot = 0, dark, z = 2, crop }) {
  return (
    <div className={`win${dark ? ' dark' : ''}`} style={{ left: x, top: y, width: w, transform: `rotate(${rot}deg)`, zIndex: z }}>
      <div className="bar"><i /><i /><i /><span>{url}</span></div>
      <div className="vp" style={crop ? { height: crop } : null}><img src={`${STILLS}${src}`} alt="" /></div>
    </div>
  );
}
const Tag = ({ x, y, rot = -2, children, alt }) => <div className={`tag${alt ? ' alt' : ''}`} style={{ left: x, top: y, transform: `rotate(${rot}deg)` }}>{children}</div>;
const Ring = ({ x, y, w, h }) => <div className="ring" style={{ left: x, top: y, width: w, height: h }} />;

function Text({ n, kicker, children, body, wide }) {
  return (
    <div className={`txt${wide ? ' wide' : ''}`}>
      <div className="kick"><b>{n}</b>{kicker}</div>
      <h1>{children}</h1>
      {body && <p>{body}</p>}
    </div>
  );
}
const Brand = ({ dark }) => <div className={`brand${dark ? ' dark' : ''}`}><BatonMark className="bm" /><span>Baton</span></div>;

const TICKETS = [
  ['PAY-1', 'Switch card payouts to the settlement webhook', 'critical', 90, 560, -6],
  ['PAY-2', 'Rotate the payout API keys', 'critical', 520, 700, 5],
  ['PAY-5', 'Merchant dashboard: settlement ETA', 'watch', 930, 610, -3],
  ['PAY-3', 'Year-end reconciliation report', 'watch', 150, 810, 4],
  ['PAY-4', 'Flaky alert on settlement queue', 'calm', 760, 840, -5],
];

const MANIFEST = [
  ['modules:', ''],
  ['  rovo:agent:', 'k'],
  ['    - key: baton-agent', ''],
  ['      actions: [prepare-handover, pass-baton,', ''],
  ['                what-was-left, who-knows, issue-trail]', ''],
  ['  action:', ''],
  ['    - key: pass-baton', ''],
  ['      actionVerb: UPDATE', ''],
  ['      inputs:', ''],
  ['        confirm:   # true only after an explicit yes', 'y'],
  ['          type: boolean', 'y'],
  ['          required: true', 'y'],
  ['  rovo:mcp:', 'k'],
  ['    - key: baton-mcp', 'm'],
  ['      tools: [prepare-handover, pass-baton,', 'm'],
  ['              what-was-left, who-knows, issue-trail]', 'm'],
];

const SLIDES = [
  // 02 the problem
  ['problem', () => (
    <>
      <Brand />
      <div className="center-head">
        <h1>Every December, half the team <em>leaves at once.</em></h1>
        <p>And the handover is one rushed message. Due dates, blockers and unanswered questions fall through the cracks.</p>
      </div>
      <div className="bubble"><span className="av">DC</span><div><b>Daniel</b> <small>4:58 PM</small><br />off from tomorrow 👋 ping me if anything</div></div>
      {TICKETS.map(([k, s, l, x, y, r]) => (
        <div key={k} className={`tk ${l}`} style={{ left: x, top: y, transform: `rotate(${r}deg)` }}><b>{k}</b><span>{s}</span></div>
      ))}
      <Sunny className="peek-r" />
    </>
  )],
  // 03 the desk
  ['desk', () => (
    <>
      <Text n="01" kicker="Going away" body="Say when you’re out. Baton reads everything you own in Jira: issues, links, due dates, comments, edit history, @mentions.">
        Tell it when. <em>It does the reading.</em>
      </Text>
      <Win src="01a-festive.png" x={590} y={200} w={870} rot={1.2} />
      <Tag x={1030} y={640} rot={-4}>Dec 20 → Jan 5</Tag>
      <Tag x={630} y={790} rot={3} alt>One click to build the pack</Tag>
    </>
  )],
  // 04 the pack
  ['pack', () => (
    <>
      <Text n="02" kicker="The handover pack" body="Every open item, ranked by how risky it is to leave: what’s due while you’re away, what blocks others, who is still waiting on you.">
        A handover pack, <em>ranked by risk.</em>
      </Text>
      <Win src="02-pack.png" x={590} y={150} w={860} rot={-1} />
      <Tag x={1000} y={120} rot={3}>2 to hand over first</Tag>
      <Tag x={1180} y={420} rot={-3} alt>Risk score 95</Tag>
      <Sunny className="peek-bl" />
    </>
  )],
  // 05 real facts
  ['facts', () => (
    <>
      <Text n="03" kicker="No guesswork" wide body="Every reason Baton gives is pulled straight from Jira data: the due date, the issue link, the comment where someone asked you something and never heard back.">
        Every reason is a <em>real fact from Jira.</em>
      </Text>
      <Win src="03-pay1.png" x={110} y={440} w={1280} rot={-0.6} />
      <Tag x={330} y={395} rot={-4}>Due while I’m away</Tag>
      <Tag x={690} y={390} rot={3}>Blocks another ticket</Tag>
      <Tag x={1040} y={395} rot={-2}>Found in the comments</Tag>
      <Tag x={760} y={850} rot={2} alt>Tunde asked. Nobody answered.</Tag>
    </>
  )],
  // 06 successors
  ['successors', () => (
    <>
      <Text n="04" kicker="Who takes what" body="For each item Baton suggests who should take it: not by job title, but by who has actually commented on, edited or owned the work. Then it spreads the load so nobody gets buried.">
        Routed to who <em>already knows it.</em>
      </Text>
      <Win src="06-record.png" url="Baton  ›  The relay" x={720} y={110} w={560} rot={1.5} />
      <Tag x={560} y={80} rot={-4}>Ranked by who worked on it</Tag>
      <Tag x={1130} y={150} rot={4} alt>Load spread evenly</Tag>
      <Dash className="peek-r" />
    </>
  )],
  // 07 the note
  ['note', () => (
    <>
      <Text n="05" kicker="The human part" wide body="The one thing a tool can’t know. Write it once; it travels with the issue to the next owner.">
        Plus the one thing <em>only you know.</em>
      </Text>
      <Win src="05-note-done.png" x={110} y={420} w={1280} rot={0.6} />
      <Tag x={1050} y={370} rot={3}>Tunde is my Dash</Tag>
      <Tag x={1020} y={880} rot={-2} alt>In your own words</Tag>
    </>
  )],
  // 08 passed
  ['passed', () => (
    <>
      <Text n="06" kicker="Pass the baton" body="One click and every issue is reassigned, with a handover comment that @mentions its new owner. Nothing changes until you say so.">
        One click. <em>Passed.</em>
      </Text>
      <Win src="08-passed.png" x={600} y={160} w={840} rot={-1.2} />
      <PassedStamp className="stamp" />
      <Tag x={560} y={720} rot={-3}>5 issues reassigned</Tag>
      <Tag x={860} y={860} rot={2} alt>Nothing moves until you confirm</Tag>
    </>
  )],
  // 09 where it lands
  ['lands', () => (
    <>
      <div className="center-head top">
        <h1>It lands where your team <em>already looks.</em></h1>
      </div>
      <Win src="11-comment.png" url="Jira  ›  PAY-1  ›  Comments" x={50} y={300} w={540} rot={-3} z={3} />
      <Win src="12-confluence.png" url="Confluence  ›  Software Development" x={515} y={280} w={480} rot={1.5} z={4} />
      <Win src="10-trail.png" url="Jira  ›  PAY-1  ›  Baton trail" x={940} y={310} w={520} rot={3} z={3} />
      <Tag x={110} y={800} rot={-3}>@mention comment</Tag>
      <Tag x={600} y={850} rot={2}>Confluence page</Tag>
      <Tag x={1040} y={800} rot={-2}>Trail on every issue</Tag>
    </>
  )],
  // 10 left to me
  ['lefttome', () => (
    <>
      <Text n="07" kicker="The other side" body="The person taking over gets one inbox: every item left to them, with the note, the reasons and the questions still waiting.">
        Dash’s side: <em>context still attached.</em>
      </Text>
      <Win src="14-lefttome.png" url="Jira  ›  Apps  ›  Baton  (signed in as Tunde)" x={600} y={150} w={840} rot={1} />
      <Tag x={1040} y={480} rot={3}>Still waiting</Tag>
      <Tag x={570} y={740} rot={-3} alt>Daniel’s note</Tag>
      <Dash className="peek-bl" />
    </>
  )],
  // 11 who knows
  ['whoknows', () => (
    <>
      <Text n="08" kicker="Who knows" body="Stuck on something? Search a key or a topic and Baton ranks the people who have really worked on it: reported, commented, edited, owned.">
        Stuck? Ask <em>who knows.</em>
      </Text>
      <Win src="13-whoknows.png" x={600} y={290} w={840} rot={-1} crop={330} />
      <Tag x={880} y={640} rot={3}>Ranked by real involvement</Tag>
      <Sunny className="peek-bl" />
    </>
  )],
  // 12 rovo + mcp
  ['agents', () => (
    <>
      <Text n="09" kicker="Rovo + MCP" body="Baton is a Rovo agent that briefs you like a teammate and only acts after you say yes. And it’s an MCP server, so Claude, Cursor or your own tools can ask who knows what.">
        A Rovo agent. <em>An MCP server.</em>
      </Text>
      <div className="code" style={{ left: 640, top: 150 }}>
        <div className="bar"><i /><i /><i /><span>manifest.yml</span></div>
        <div className="lines">{MANIFEST.map(([l, c], i) => <div key={i} className={`ln ${c}`}>{l || ' '}</div>)}</div>
      </div>
      <div className="yes">Only after you say yes</div>
      <div className="chips"><span>Claude</span><span>Cursor</span><span className="hot">Your own tools</span></div>
    </>
  )],
  // 13 architecture
  ['architecture', () => (
    <>
      <div className="center-head top">
        <h1>How it’s <em>built.</em></h1>
        <p>One Forge app. One engine. Four ways in.</p>
      </div>
      <div className="arch">
        <div className="col">
          <div className="box in"><b>Baton desk</b><small>jira:globalPage · Custom UI</small></div>
          <div className="box in"><b>Baton trail</b><small>jira:issuePanel</small></div>
          <div className="box in"><b>Rovo agent</b><small>rovo:agent · 5 actions</small></div>
          <div className="box in"><b>MCP server</b><small>rovo:mcp · 5 tools</small></div>
        </div>
        <div className="arrows">→</div>
        <div className="col mid">
          <div className="box core"><b>Forge functions</b><small>Node.js 24 · resolver + action handlers</small></div>
          <div className="box core eng"><b>Engine</b><small>risk score · successors · load balance · reasons</small></div>
        </div>
        <div className="arrows">→</div>
        <div className="col">
          <div className="box out"><b>Jira REST</b><small>issues · links · comments · changelog · assign</small></div>
          <div className="box out"><b>Confluence REST</b><small>handover page</small></div>
          <div className="box out"><b>Forge storage</b><small>packs · notes · trail</small></div>
        </div>
      </div>
      <div className="foot">Built on Atlassian Forge · Jira + Confluence + Rovo</div>
    </>
  )],
  // 14 dark mode
  ['dark', () => (
    <div className="darkbg">
      <Text n="10" kicker="Native feel" body="Built to sit inside Jira: follows Jira’s light or dark theme, so it looks like part of the product, not a bolt-on.">
        Light or dark, <em>it feels at home.</em>
      </Text>
      <Win src="15-dark.png" x={600} y={170} w={840} rot={1} dark />
      <Brand dark />
    </div>
  )],
];

const q = new URLSearchParams(location.search);
const only = q.get('n');
function App() {
  const list = SLIDES.map((s, i) => [i + 2, ...s]).filter(([n]) => !only || String(n) === only);
  return list.map(([n, key, Body]) => <section key={key} className={`slide s-${key}`} data-n={n} data-key={key}><Body /></section>);
}
window.__slides = SLIDES.map(([k], i) => [i + 2, k]);
createRoot(document.getElementById('root')).render(<App />);
document.fonts.ready.then(() => { window.__ready = true; });
