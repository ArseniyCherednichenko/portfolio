// Single source of truth for the /reading page — "The shelf". This is the
// reading-page convention done in the site's own voice and, above all, done
// HONESTLY: it is built in the open, and it would rather sit half-empty than be
// stocked with books that were only skimmed. It is the honest companion to the
// /uses and /now pages — less what is on the machine, more what is on the mind.
//
// The page has two honest halves:
//
//   1. CURRENTS — the handful of questions Arseniy actually reads *around*.
//      Every one of these is REAL and already stated elsewhere on the site
//      (now.ts, bio.ts, the About page, the craft notes). Nothing here invents a
//      title, a claim, or a conclusion — each current links back to the page
//      where that thinking already lives, so a reader can check it against the
//      rest of the site rather than take it on faith.
//
//   2. THE SHELF — the specific titles, deliberately still filling. These are
//      clearly-marked open slots, in exactly the honest-placeholder convention
//      the /uses and /now pages already use ("To fill in"). They are prompts,
//      not claims. The rule, stated on now.ts and kept here: leave a shelf
//      honestly empty rather than list something only half-read.
//
// EDITING: move LAST_UPDATED to the day you touch this. Add a real book only
// once it has genuinely earned its place — then give its SHELF entry a real
// `title`/`author`/`note` and drop `placeholder`. Never invent one.

/** ISO date (YYYY-MM-DD) the entries below were last revised. */
export const LAST_UPDATED = '2026-12-14'

/** Where Arseniy is, for the little dateline under the title. */
export const LOCATION = 'Berlin'

/**
 * A "current" — one of the questions the reading actually circles. Real, and
 * echoed elsewhere on the site; `to`/`toLabel` point at the page where that
 * thinking already lives so none of it has to be taken on trust.
 */
export interface Current {
  /** Small category label, e.g. "The question under the product". */
  label: string
  /** One-line headline for the current. */
  title: string
  /** A sentence or two of honest detail — no new claim beyond what the linked page already carries. */
  body: string
  /** The on-site page where this thinking already lives. */
  to: string
  /** The wording for that link. */
  toLabel: string
}

/**
 * The questions the reading circles. Deliberately broader than any one product:
 * Guided is the occasion for the first one, not the subject of the page. Each is
 * true and already present elsewhere on the site.
 */
export const CURRENTS: readonly Current[] = [
  {
    label: 'Teaching',
    title: 'When to withhold the answer',
    body: 'The question under Guided turns out not to be about tutoring at all: it is about restraint — knowing when to hold the answer back so the understanding is actually earned. That reads, to me, as an interface question as much as a teaching one.',
    to: '/craft',
    toLabel: 'Read the craft notes',
  },
  {
    label: 'Motion',
    title: 'Why a thing moves the way it does',
    body: 'Most interface motion is decoration. The reading I keep going back to is about the opposite: the physics underneath, so a transition carries weight and intent rather than just easing. It is why the playground has drifted from UI effects into linkages, fields, and the odd engine, built from the mechanism up.',
    to: '/playground',
    toLabel: 'Wander the playground',
  },
  {
    label: 'Systems',
    title: 'Keeping the seams invisible',
    body: 'Design, frontend, backend, and applied AI, held together by one pair of hands so a user never feels the joins. The thing I read around here is less any single layer than how they are supposed to meet — the product as one surface, not four stitched ones.',
    to: '/stack',
    toLabel: 'See the stack',
  },
  {
    label: 'Platform',
    title: 'Learning a platform the slow way',
    body: 'Native iOS is the deliberate stretch right now — SwiftUI learned by building the real screens, not the tutorials. The reading is the quiet conventions: the layout model, the gesture grammar, the small platform manners a native user only notices when they are missing.',
    to: '/now',
    toLabel: 'What I am on now',
  },
  {
    label: 'In the open',
    title: 'Making the work checkable',
    body: 'A component most days, shipped here in public, understood before it lands. Less a thing I read about than a thing I practise — but the writing on working in the open, and on craft you can verify rather than claim, is the current that keeps the whole site honest.',
    to: '/changelog',
    toLabel: 'Read the build log',
  },
]

/**
 * One slot on the shelf. A real book carries `title`/`author`; an open slot is
 * marked `placeholder` and renders with the honest "To fill in" treatment — a
 * prompt for the specific titles, never a claim that they are already here.
 */
export interface ShelfSlot {
  /** The honest area this slot is reserved for. */
  area: string
  /** The book's title — only once it has genuinely earned its place. */
  title?: string
  /** The book's author. */
  author?: string
  /** An honest line: why it belongs, or — for an open slot — what it is holding space for. */
  note: string
  /** Marks an open slot: a prompt to fill in later, not a current claim. */
  placeholder?: boolean
}

/**
 * The shelf itself — deliberately still filling. Every slot is open for now:
 * honest blanks in the convention the rest of the site already uses, not
 * invented reading. Replace a slot with a real book (set `title`/`author`, drop
 * `placeholder`) only once it has actually earned the space.
 */
export const SHELF: readonly ShelfSlot[] = [
  {
    area: 'On interface & motion',
    note: 'The books and essays on craft that have genuinely changed how I build. Left open until I can name them without rounding up.',
    placeholder: true,
  },
  {
    area: 'On teaching & learning',
    note: 'What shapes how I think about software that teaches rather than tells. Ask me in person for now, and watch this slot fill.',
    placeholder: true,
  },
  {
    area: 'On AI, used well',
    note: 'The writing on applied AI I keep returning to — added here once I can point to the pieces, not the vibe around them.',
    placeholder: true,
  },
]

/** How many currents are real (all of them) — read live so a count never drifts. */
export const CURRENTS_COUNT = CURRENTS.length

/** How many shelf slots are still open, for the honest dateline. */
export const SHELF_OPEN_COUNT = SHELF.filter((s) => s.placeholder).length

/** How many shelf slots hold a real, named book so far. */
export const SHELF_FILLED_COUNT = SHELF.filter((s) => !s.placeholder).length
