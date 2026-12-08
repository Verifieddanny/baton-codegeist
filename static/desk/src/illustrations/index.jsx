// Hand-drawn illustrations for Baton. Plain SVG with an ink-wobble filter so
// the lines feel drawn rather than vector-perfect. Colours come from CSS
// variables so the drawings follow Jira's light and dark themes.

const INK = 'var(--b-ink)';
const stroke = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' };
// Shapes without their own fill inherit fill="none" from each drawing's group,
// so a spread `stroke` can't wipe out a colour set before it.
const limb = (w = 9) => ({ ...stroke, strokeWidth: w });

export function Wobble({ id = 'wobble', scale = 1.6 }) {
  return (
    <defs>
      <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={scale} />
      </filter>
    </defs>
  );
}

/** Hero: the leaver, in a sun hat and dragging a suitcase, hands the baton on. */
export function RelayHandoff({ className, title = 'Ada, off on holiday, hands the baton to Tunde', viewBox = '0 0 540 300' }) {
  return (
    <svg className={className} viewBox={viewBox} role="img" aria-label={title}>
      <Wobble id="w-hero" />
      <g fill="none" filter="url(#w-hero)">
        <g className="rh-sky">
        {/* sun + clouds */}
        <circle cx="70" cy="58" r="26" fill="var(--b-mustard)" {...stroke} />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a} x1={70 + Math.cos((a * Math.PI) / 180) * 36} y1={58 + Math.sin((a * Math.PI) / 180) * 36} x2={70 + Math.cos((a * Math.PI) / 180) * 46} y2={58 + Math.sin((a * Math.PI) / 180) * 46} {...stroke} />
        ))}
        <path d="M430 60 q8 -18 26 -10 q10 -14 26 -2 q18 0 16 16 q-2 12 -16 12 h-46 q-16 -2 -6 -16z" fill="var(--b-paper-2)" {...stroke} />

        </g>
        {/* track */}
        <g className="rh-track">
        <path d="M10 266 H530" {...stroke} />
        <path d="M30 286 h40 M110 286 h40 M190 286 h40 M270 286 h40 M350 286 h40 M430 286 h40" {...stroke} strokeDasharray="1 0" opacity="0.5" />

        </g>
        <g className="rh-leaver">
        {/* ---- Leaver (left) ---- */}
        {/* suitcase on wheels */}
        <rect x="46" y="196" width="58" height="56" rx="8" fill="var(--b-tomato)" {...stroke} />
        <path d="M58 196 v56 M92 196 v56" {...stroke} opacity="0.6" />
        <circle cx="60" cy="258" r="6" fill="var(--b-paper)" {...stroke} />
        <circle cx="92" cy="258" r="6" fill="var(--b-paper)" {...stroke} />
        <circle cx="75" cy="222" r="8" fill="var(--b-mustard)" {...stroke} strokeWidth="2" />
        <path d="M104 206 L128 178" {...stroke} />
        {/* back leg */}
        <path d="M158 196 L132 222 L108 214" {...limb(11)} />
        <ellipse cx="104" cy="214" rx="11" ry="6" fill={INK} />
        {/* back arm (holding suitcase handle) */}
        <path d="M164 138 L146 162 L128 178" {...limb(9)} />
        {/* torso: holiday shirt */}
        <path d="M156 120 q30 -8 40 8 l-10 66 q-20 10 -42 0 z" fill="var(--b-tomato)" {...stroke} />
        <circle cx="168" cy="146" r="4" fill="var(--b-paper)" />
        <circle cx="182" cy="164" r="4" fill="var(--b-paper)" />
        <circle cx="162" cy="176" r="4" fill="var(--b-paper)" />
        {/* shorts */}
        <path d="M146 188 q20 8 40 0 l2 16 q-22 8 -44 0z" fill="var(--b-sky)" {...stroke} />
        {/* front leg */}
        <path d="M170 202 L196 230 L190 262" {...limb(11)} />
        <ellipse cx="196" cy="263" rx="13" ry="6" fill={INK} />
        {/* front arm + baton */}
        <path d="M188 136 L218 152 L246 144" {...limb(9)} />
        <rect className="rh-baton" x="240" y="134" width="44" height="14" rx="6" transform="rotate(-8 262 141)" fill="var(--b-mustard)" {...stroke} />
        {/* head */}
        <circle cx="176" cy="96" r="25" fill="var(--b-skin-a)" {...stroke} />
        <path d="M168 104 q8 7 16 0" {...stroke} strokeWidth="2.5" />
        {/* sunglasses */}
        <path d="M160 90 h12 q2 9 -6 9 q-7 0 -6 -9z M180 90 h13 q1 9 -7 9 q-7 0 -6 -9z M172 92 h8" fill={INK} {...stroke} strokeWidth="2" />
        {/* sun hat */}
        <ellipse cx="176" cy="75" rx="40" ry="9" fill="var(--b-mustard)" {...stroke} />
        <path d="M156 74 q2 -24 20 -24 q18 0 20 24" fill="var(--b-mustard)" {...stroke} />
        <path d="M157 68 q19 6 38 0" {...stroke} stroke="var(--b-tomato)" strokeWidth="5" />
        {/* motion lines */}
        <path d="M20 150 h36 M10 172 h28 M24 128 h22" {...stroke} opacity="0.55" />

        </g>
        <g className="rh-successor">
        {/* ---- Successor (right) ---- */}
        {/* back leg */}
        <path d="M344 196 L326 232 L302 258" {...limb(11)} />
        <ellipse cx="300" cy="260" rx="13" ry="6" fill={INK} />
        {/* back arm reaching for the baton */}
        <path d="M350 136 L322 146 L296 144" {...limb(9)} />
        <path d="M296 144 l-10 -6 M296 144 l-11 2 M296 144 l-9 8" {...stroke} strokeWidth="3.5" />
        {/* torso: jersey */}
        <path d="M340 122 q28 -8 40 6 l-12 64 q-22 10 -42 0 z" fill="var(--b-sky)" {...stroke} />
        <text x="352" y="170" fontFamily="var(--b-display)" fontSize="26" fontWeight="700" fill="var(--b-paper)">2</text>
        <path d="M330 188 q20 8 40 0 l2 14 q-22 8 -44 0z" fill={INK} {...stroke} />
        {/* front leg lifted */}
        <path d="M356 200 L392 210 L404 240" {...limb(11)} />
        <ellipse cx="408" cy="242" rx="13" ry="6" fill={INK} transform="rotate(20 408 242)" />
        {/* front arm pumping */}
        <path d="M374 134 L398 154 L414 130" {...limb(9)} />
        {/* head */}
        <circle cx="364" cy="94" r="24" fill="var(--b-skin-b)" {...stroke} />
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={346 + i * 9} cy={74 + (i % 2) * 4} r="8" fill={INK} />
        ))}
        <path d="M341 84 q23 -8 46 0" {...stroke} stroke="var(--b-tomato)" strokeWidth="6" />
        <circle cx="372" cy="96" r="2.6" fill={INK} />
        <circle cx="358" cy="96" r="2.6" fill={INK} />
        <path d="M358 106 q8 6 16 0" {...stroke} strokeWidth="2.5" />
        <path d="M440 120 h40 M452 142 h34 M446 164 h26" {...stroke} opacity="0.55" />

        </g>
        {/* calendar tag */}
        <g className="rh-cal" transform="rotate(-6 250 70)">
          <rect x="218" y="40" width="70" height="60" rx="6" fill="var(--b-paper)" {...stroke} />
          <rect x="218" y="40" width="70" height="16" rx="6" fill="var(--b-tomato)" {...stroke} />
          <text x="253" y="88" textAnchor="middle" fontFamily="var(--b-display)" fontSize="24" fontWeight="700" fill={INK}>20</text>
          <text x="253" y="53" textAnchor="middle" fontFamily="var(--b-ui)" fontSize="10" fontWeight="700" fill="var(--b-paper)">DEC</text>
        </g>
      </g>
    </svg>
  );
}

/** A lone baton on an empty lane: work with nobody obvious to take it. */
export function EmptyLane({ className }) {
  return (
    <svg className={className} viewBox="0 0 160 90" role="img" aria-label="An empty lane with a dropped baton">
      <Wobble id="w-lane" scale={1.2} />
      <g fill="none" filter="url(#w-lane)">
        <path d="M6 70 H154 M6 84 H154" {...stroke} strokeWidth="2.5" />
        <rect x="58" y="56" width="40" height="12" rx="5" transform="rotate(12 78 62)" fill="var(--b-mustard)" {...stroke} strokeWidth="2.5" />
        <path d="M118 66 V22" {...stroke} strokeWidth="2.5" />
        <path d="M118 22 l26 8 l-26 8z" fill="var(--b-tomato)" {...stroke} strokeWidth="2.5" />
        <text x="126" y="35" fontFamily="var(--b-display)" fontSize="11" fontWeight="700" fill="var(--b-paper)">?</text>
        <path d="M24 48 q6 -8 12 0 q6 8 12 0" {...stroke} strokeWidth="2" opacity="0.5" />
      </g>
    </svg>
  );
}

/** Loading: a runner bouncing along (animated with CSS). */
export function Jogger({ className }) {
  return (
    <svg className={className} viewBox="0 0 120 120" role="img" aria-label="Running through the work">
      <Wobble id="w-jog" scale={1.2} />
      <g fill="none" filter="url(#w-jog)" className="jogger-body">
        <path d="M58 70 L44 88 L30 84" {...limb(7)} className="jog-leg-a" />
        <path d="M62 70 L80 86 L76 106" {...limb(7)} className="jog-leg-b" />
        <path d="M54 40 q18 -6 24 4 l-6 30 q-12 6 -24 0z" fill="var(--b-sky)" {...stroke} strokeWidth="2.5" />
        <path d="M56 46 L42 58 L34 50" {...limb(6)} />
        <path d="M74 46 L88 56 L100 48" {...limb(6)} />
        <rect x="96" y="40" width="20" height="8" rx="4" fill="var(--b-mustard)" {...stroke} strokeWidth="2" />
        <circle cx="66" cy="24" r="14" fill="var(--b-skin-b)" {...stroke} strokeWidth="2.5" />
        <path d="M53 18 q13 -10 26 0" {...stroke} stroke="var(--b-tomato)" strokeWidth="5" />
        <path d="M10 60 h18 M6 74 h14" {...stroke} strokeWidth="2.5" opacity="0.5" />
      </g>
    </svg>
  );
}

/** A rubber stamp for a completed handover. */
export function PassedStamp({ className, label = 'PASSED' }) {
  return (
    <svg className={className} viewBox="0 0 200 110" role="img" aria-label={`Stamped ${label}`}>
      <Wobble id="w-stamp" scale={2.4} />
      <g fill="none" filter="url(#w-stamp)" transform="rotate(-9 100 55)">
        <rect x="12" y="16" width="176" height="78" rx="12" fill="none" stroke="var(--b-tomato)" strokeWidth="6" />
        <rect x="22" y="26" width="156" height="58" rx="8" fill="none" stroke="var(--b-tomato)" strokeWidth="2.5" />
        <text x="100" y="68" textAnchor="middle" fontFamily="var(--b-display)" fontSize="34" fontWeight="800" letterSpacing="4" fill="var(--b-tomato)">{label}</text>
      </g>
    </svg>
  );
}

/** Someone at a desk receiving a stack of handed-over folders. */
export function Inbox({ className }) {
  return (
    <svg className={className} viewBox="0 0 260 170" role="img" aria-label="A teammate receiving handed-over work">
      <Wobble id="w-inbox" scale={1.4} />
      <g fill="none" filter="url(#w-inbox)">
        <path d="M10 140 H250" {...stroke} />
        <rect x="120" y="96" width="120" height="12" rx="3" fill="var(--b-paper-2)" {...stroke} />
        <path d="M132 108 v32 M228 108 v32" {...stroke} />
        {/* folder stack */}
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${150 + i * 4} ${82 - i * 12}) rotate(${i * 3 - 3})`}>
            <rect width="62" height="14" rx="3" fill={['var(--b-sky)', 'var(--b-mint)', 'var(--b-mustard)'][i]} {...stroke} strokeWidth="2.5" />
            <path d="M8 7 h18" {...stroke} strokeWidth="2" />
          </g>
        ))}
        <rect x="196" y="40" width="30" height="9" rx="4" fill="var(--b-tomato)" {...stroke} strokeWidth="2.5" transform="rotate(-20 211 44)" />
        {/* person */}
        <path d="M70 140 v-34 M92 140 v-34" {...limb(9)} />
        <path d="M58 70 q24 -10 46 0 l-4 40 q-20 6 -38 0z" fill="var(--b-mint)" {...stroke} />
        <path d="M100 80 L124 92 L146 86" {...limb(8)} />
        <path d="M62 80 L50 104" {...limb(8)} />
        <circle cx="81" cy="46" r="22" fill="var(--b-skin-a)" {...stroke} />
        <path d="M60 40 q4 -26 30 -22 q16 4 14 22 q-8 -12 -26 -10 q-10 2 -18 10z" fill={INK} />
        <circle cx="88" cy="48" r="2.4" fill={INK} />
        <circle cx="74" cy="48" r="2.4" fill={INK} />
        <path d="M76 58 q6 4 12 0" {...stroke} strokeWidth="2.2" />
        <path d="M110 30 l6 -10 M118 36 l10 -6 M104 26 l0 -12" {...stroke} strokeWidth="2.5" />
      </g>
    </svg>
  );
}

/** Who knows: a person with a magnifying glass over a crowd of avatars. */
export function Lookout({ className }) {
  return (
    <svg className={className} viewBox="0 0 260 170" role="img" aria-label="Looking for who knows">
      <Wobble id="w-look" scale={1.4} />
      <g fill="none" filter="url(#w-look)">
        <path d="M10 150 H250" {...stroke} />
        {[{ x: 150, c: 'var(--b-sky)' }, { x: 190, c: 'var(--b-mustard)' }, { x: 228, c: 'var(--b-mint)' }].map((p, i) => (
          <g key={i}>
            <path d={`M${p.x - 16} 150 q0 -34 16 -34 q16 0 16 34z`} fill={p.c} {...stroke} strokeWidth="2.5" />
            <circle cx={p.x} cy="102" r="12" fill={i === 1 ? 'var(--b-skin-a)' : 'var(--b-skin-b)'} {...stroke} strokeWidth="2.5" />
          </g>
        ))}
        <path d="M60 150 v-36 M80 150 v-36" {...limb(9)} />
        <path d="M48 78 q22 -10 44 0 l-4 38 q-18 6 -36 0z" fill="var(--b-tomato)" {...stroke} />
        <path d="M88 86 L112 82 L128 70" {...limb(8)} />
        <circle cx="146" cy="58" r="22" fill="var(--b-paper)" fillOpacity="0.55" {...stroke} strokeWidth="4" />
        <path d="M130 74 L120 86" {...stroke} strokeWidth="7" />
        <path d="M140 52 q6 -6 12 0" {...stroke} strokeWidth="2" opacity="0.6" />
        <circle cx="70" cy="54" r="21" fill="var(--b-skin-b)" {...stroke} />
        <path d="M50 50 q2 -22 22 -22 q18 0 20 20 q-10 -8 -22 -6 q-12 2 -20 8z" fill={INK} />
        <circle cx="78" cy="56" r="2.4" fill={INK} />
        <circle cx="64" cy="56" r="2.4" fill={INK} />
        <path d="M66 66 h10" {...stroke} strokeWidth="2.2" />
      </g>
    </svg>
  );
}

/** Tiny baton mark used as a bullet in the trail. */
export function BatonMark({ className }) {
  return (
    <svg className={className} viewBox="0 0 40 20" aria-hidden="true">
      <rect x="3" y="5" width="34" height="10" rx="5" fill="var(--b-mustard)" stroke={INK} strokeWidth="2.2" />
      <path d="M12 5 v10 M28 5 v10" stroke={INK} strokeWidth="1.6" opacity="0.5" />
    </svg>
  );
}
