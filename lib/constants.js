// ── Design tokens ─────────────────────────────────────────────────────────────
// These mirror the Tailwind @theme tokens in app/globals.css.
// Use Tailwind classes (bg-p-purple, text-p-white …) in JSX wherever possible.
// Use C.* only for inline styles that can't be expressed as Tailwind classes
// (e.g. dynamic gradients, complex box-shadows with opacity hex suffixes).
export const C = {
  bg:          '#0a0a0c',
  bgCard:      '#111116',
  bgCardHover: '#16161e',
  bgSidebar:   '#0d0d11',
  bgNavbar:    '#0d0d11',
  bgInput:     '#1a1a22',
  purple:      '#7c3aed',
  purpleLight: '#8b5cf6',
  purpleDim:   '#4c1d95',
  purpleBorder:'#6d28d9',
  green:       '#10b981',
  red:         '#ef4444',
  white:       '#f8f8ff',
  gray:        '#6b7280',
  grayLight:   '#9ca3af',
  grayDim:     '#374151',
  border:      '#1f1f2e',
};

// Shared color for a stance label — Agree/Disagree/Neutral — wherever it's
// shown (statement selection, matchmaking summary, debate room).
export function stanceColor(stance) {
  if (stance === 'Agree') return C.green;
  if (stance === 'Disagree') return C.red;
  if (stance === 'Neutral') return C.purpleLight;
  return C.grayLight;
}

// ── Signup rules ─────────────────────────────────────────────────────────────
// Minimum age to create a Parleyz account. Kept as a single named constant so
// it stays configurable rather than hardcoded across validation + DB checks.
export const MIN_AGE = 16;

// ── Debate room rules ────────────────────────────────────────────────────────
// Only show the rating screen if the discussion ran longer than this.
// Per client request (2026-07-21): lowered from 5 minutes to 1 minute.
export const MIN_RATED_DEBATE_SECONDS = 1 * 60;

// ── Matchmaking rules ────────────────────────────────────────────────────────
// A tab left open on "Finding Conversation" polls forever with nothing to
// stop it — last_seen_at keeps refreshing every poll, so the queue row never
// goes stale even if the person forgot about the tab days ago. Auto-cancel
// the search after this long so a forgotten/background tab can't sit in the
// queue indefinitely and silently auto-match with whoever picks the same
// statement later.
export const MAX_QUEUE_WAIT_SECONDS = 3 * 60;

// ── Shared button base style (for complex inline-style buttons) ────────────
export const btnBase = {
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '12px 20px', borderRadius: 10, border: 'none', cursor: 'pointer',
  fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", fontWeight: 600,
  fontSize: 14, transition: 'all 0.2s ease', letterSpacing: '0.02em',
};

// ── Session identity helpers (no-auth MVP) ─────────────────────────────────
const DEBATE_NAMES = [
  'Alex Chen', 'Maya Patel', 'Jordan Smith', 'Riley Johnson',
  'Sam Williams', 'Drew Martinez', 'Taylor Kim', 'Blake Rodriguez',
  'Casey Brown', 'Morgan Davis', 'Quinn Wilson', 'Avery Garcia',
];

export function randomName() {
  return DEBATE_NAMES[Math.floor(Math.random() * DEBATE_NAMES.length)];
}

export function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

export function statementToRoomName(statement) {
  return statement
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

// ── Static data (will be replaced by API/DB calls via TanStack Query) ──────
export const CATEGORIES = [
  { name: 'Politics',   icon: '🏛️' },
  { name: 'Economics',  icon: '📈' },
  { name: 'Technology', icon: '⚙️' },
  { name: 'Philosophy', icon: '🧠' },
  { name: 'Sports',     icon: '⚽' },
  { name: 'Theology',   icon: '✝️' },
];

export const STATEMENTS_BY_CAT = {
  Politics: [
    'Universal Basic Income is necessary for economic stability',
    'Electoral college should be abolished in favor of popular vote',
    'Political parties do more harm than good to democracy',
    'Lobbying is a form of legalized corruption',
    'Term limits should be mandatory for all elected officials',
  ],
  Technology: [
    'AI will replace most white-collar jobs within 20 years',
    'Social media does more harm than good to society',
    'Big Tech companies should be broken up by regulators',
    'Nuclear energy is essential for achieving net-zero by 2050',
    'EVs will not solve emissions without massive grid reform',
  ],
  Economics: [
    'Carbon taxes are more effective than cap-and-trade systems',
    'Free trade agreements benefit developing nations more than tariffs',
    'Central banks should adopt cryptocurrency as reserve assets',
    'Universal healthcare is economically more efficient',
    'Automation requires universal basic income as a policy response',
  ],
  Philosophy: [
    'Free will is an illusion in a deterministic universe',
    'Moral relativism undermines the basis of human rights',
    'Consciousness cannot be explained by materialism alone',
    'Utilitarianism is the most coherent ethical framework',
    'Personal identity persists beyond physical continuity',
  ],
  Sports: [
    'Performance-enhancing drugs should be allowed in sports',
    'Sports betting harms the integrity of athletic competition',
    'Athletes have a moral obligation to use their platform politically',
    'Video gaming deserves recognition as an Olympic sport',
    'Salary caps are essential for competitive balance in leagues',
  ],
  Theology: [
    'Science and religion are fundamentally incompatible',
    'Secular states produce better outcomes for religious minorities',
    'Religious institutions should be subject to the same taxes as corporations',
    'Belief in god is a rational position without empirical evidence',
    "Religious upbringing limits children's intellectual development",
  ],
};

export const LIVE_DEBATES = [
  { name: 'AI Ethics Debate',           sub: 'Technology', viewers: '1.2k' },
  { name: 'Climate Policy',             sub: 'Politics',   viewers: '856'  },
  { name: 'Free Will vs Determinism',   sub: 'Philosophy', viewers: '743'  },
];
