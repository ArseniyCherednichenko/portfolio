// Single source of truth for the /now page — a snapshot of what Arseniy is
// focused on at the moment, in the spirit of the "now page" convention
// (nownownow.com). This is deliberately time-stamped: a now page is honest
// precisely because it goes stale, so LAST_UPDATED reflects when the content
// below was actually last revised, not when the site was built or deployed.
//
// EDITING: change LAST_UPDATED to today's date whenever you touch the items.
// Keep everything here true. Entries marked `placeholder: true` render with a
// visible "to fill in" treatment — they are honest prompts, not claims, and
// should be replaced with real detail (or removed) rather than left forever.
//
// The hand-built count is read from the single source of truth in stats.ts and
// interpolated below, so the "open workbench" line can never quietly fall behind
// the real number as the library grows — the thing it is measuring.

import { COMPONENT_COUNT } from './stats'

/** ISO date (YYYY-MM-DD) the entries below were last revised. */
export const LAST_UPDATED = '2026-12-14'

/** Where Arseniy is, for the little dateline under the title. */
export const LOCATION = 'Berlin'

export interface NowItem {
  /** Small category label, e.g. "Building". */
  label: string
  /** One-line headline for the focus. */
  title: string
  /** A sentence or two of honest detail. */
  body: string
  /**
   * A longer, honest elaboration shown when the card is opened into its detail
   * dialog — an array of paragraph strings. These only expand on the one-line
   * `body`: no new claim, client, metric, or result appears here that is not
   * already true elsewhere on the site. A placeholder item has none.
   */
  detail?: string[]
  /** An internal route the detail dialog links out to, if one is relevant. */
  to?: string
  /** The wording for that link, e.g. "See the project". */
  toLabel?: string
  /** Marks an item as a prompt to fill in later, not a current claim. */
  placeholder?: boolean
  /**
   * How well this focus survives the page going stale, by feel — 0 means "true
   * only for this stretch, distrust it first once the date is old", 1 means
   * "a standing thing that will still be true long past this revision". This is
   * the now-page's defining honesty made into a reading: a now page is honest
   * because it decays, so this says, per line, which parts are decay-proof and
   * which are the first to lie as the snapshot ages. A self-report, not a
   * tracked figure — the component says so on its face. Placeholders omit it.
   */
  staying?: number
  /** One honest line on WHY this focus lasts, or doesn't. Pairs with `staying`. */
  stayNote?: string
}

/**
 * A segment of "the shape of the week" — a self-reported, by-feel split of where
 * attention actually goes right now. This is the honest companion to the focus
 * grid: the grid lists what the focuses *are*, this shows roughly how big each
 * one is, so Guided reads as one slice among several rather than the whole.
 *
 * HONESTY: `share` is a rough proportion by feel, not a tracked figure — there
 * is no time sheet behind it, and the component says so on its face. The shares
 * are kept to clean numbers that sum to 100 so the bar reads cleanly; they are
 * not a claim of precision. `now` ties a segment back to a NOW_ITEM `label` so
 * the two stay in step. Edit alongside NOW_ITEMS and move LAST_UPDATED.
 */
export interface AttentionSegment {
  /** Stable key, used for animation and hover state. */
  key: string
  /** Short name of the slice. */
  name: string
  /** Rough share of attention, by feel. The shares sum to 100. */
  share: number
  /** One honest line of what this slice actually is. */
  note: string
  /** The NOW_ITEM `label` this slice corresponds to, to keep the two in step. */
  now: string
}

/** Roughly how a week splits, by feel. Sums to 100. Not a time sheet. */
export const ATTENTION: readonly AttentionSegment[] = [
  {
    key: 'guided',
    name: 'Guided, the product',
    share: 45,
    note: 'The interface, the native iOS app, and the Supabase backend under both. Where most of the hours go.',
    now: 'Building',
  },
  {
    key: 'workbench',
    name: 'The open workbench',
    share: 18,
    note: 'Motion design in public — a new hand-built component most days, built from the physics up.',
    now: 'Sharpening',
  },
  {
    key: 'school',
    name: 'School, in Berlin',
    share: 17,
    note: 'Still a student, building real products in parallel rather than waiting until after.',
    now: 'Studying',
  },
  {
    key: 'ios',
    name: 'Learning native iOS',
    share: 12,
    note: 'SwiftUI the slow way — the real screens, the gesture model, the platform conventions.',
    now: 'Learning',
  },
  {
    key: 'teaching',
    name: 'Teaching & reading',
    share: 8,
    note: 'How software should teach, the restraint it takes, and the reading around it.',
    now: 'Thinking about',
  },
]

export const NOW_ITEMS: readonly NowItem[] = [
  {
    label: 'Building',
    title: 'Guided, most days',
    body: 'A Socratic AI tutor for students aged 8 to 18 — web, native iOS, and the Supabase backend underneath. It takes most of my hours, but the craft behind it is the constant, not the product.',
    detail: [
      'I co-founded Guided, so the work runs the whole width of it: the interface, the native app, and the Supabase backend that holds it together. Most weeks that means moving between all three rather than living in one.',
      'It sits here on the Now page as one focus among several on purpose. It is where the hours go, but it is not the whole of what I am, and this site is the place I keep proving that to myself.',
    ],
    to: '/work/guided',
    toLabel: 'See the project',
    staying: 0.82,
    stayNote:
      'I co-founded it. This is not a stretch that ends on a date — it will still be here, in some form, when this snapshot is long stale.',
  },
  {
    label: 'Learning',
    title: 'Native iOS with SwiftUI',
    body: 'Getting properly fluent in SwiftUI so the iOS app feels native rather than ported. Layout, gestures, and the small platform conventions that make an app feel at home on the phone.',
    detail: [
      'The web comes easily to me now; the phone is the deliberate stretch. I am learning SwiftUI the slow way — building the real screens, not tutorials — so I understand the layout system and the gesture model rather than fighting them.',
      'The aim is an app that feels made for the platform: the transitions, the touch targets, the quiet conventions a native user never notices until they are missing.',
    ],
    staying: 0.3,
    stayNote:
      'A deliberate push, not a fixture. It ends the day SwiftUI stops being the hard part — then it quietly drops off this page and becomes just a thing I know.',
  },
  {
    label: 'Sharpening',
    title: 'Motion design, in public',
    body: `This site is my open workbench for interface animation, now ${COMPONENT_COUNT} hand-built components — pinned scroll and magnetic controls, cursor fields and self-drawing line art, and lately whole mechanisms and simulations built from the physics up. A new one most days. If it lands here, I understand it.`,
    detail: [
      'The playground is not a portfolio of finished things so much as a practice done in the open. Something new most days, built from scratch, no UI kit underneath — the rule is that it only ships here once I actually understand how it works.',
      'It has grown past UI effects into the harder stuff: linkages that trace real curves, fields solved frame by frame, the odd piston engine. The point is the same either way — you can watch the range grow commit by commit rather than take my word for it.',
    ],
    to: '/playground',
    toLabel: 'Wander the playground',
    staying: 0.88,
    stayNote:
      'The practice, not a project. It predates this stretch by a long way and I expect it to outlast it by years — the most decay-proof line here.',
  },
  {
    label: 'Thinking about',
    title: 'How software should teach',
    body: 'The interesting question in Guided is restraint: when to withhold the answer so the understanding is earned. It keeps pulling me back to how interfaces guide attention without shouting.',
    detail: [
      'A tutor that just hands over the answer teaches nothing. The hard part is the restraint — knowing when to hold it back so the understanding is actually earned. That question turns out to be an interface question as much as a teaching one.',
      'It bleeds into how I think about motion here: guiding attention without shouting, letting a screen lead the eye rather than grab it.',
    ],
    to: '/craft',
    toLabel: 'Read the craft notes',
    staying: 0.72,
    stayNote:
      'A question, not a task. The specifics will move, but I expect to still be turning this one over long after this snapshot is gone.',
  },
  {
    label: 'Studying',
    title: 'Finishing school in Berlin',
    body: 'Still a student, building real products in parallel. The plan is to keep both honest — ship things people use while the foundations are still being laid.',
    detail: [
      'I am still in school in Berlin, building real products alongside it rather than waiting until after. Keeping both honest is the whole trick: not letting the studying become an excuse, and not letting the shipping crowd it out.',
      'It is an unusual way to do it, and I would rather it stay that way than tidy the story up.',
    ],
    to: '/about',
    toLabel: 'Read the long story',
    staying: 0.45,
    stayNote:
      'True until I graduate, then gone from this page for good — honestly the line here with the firmest expiry date on it.',
  },
  {
    label: 'Reading',
    title: 'A shelf, filling in the open',
    body: 'The reading now has a page of its own: the handful of real questions it circles, and the specific titles still filling honestly rather than all at once. I would rather leave a shelf empty than list something I only skimmed.',
    detail: [
      'The shelf page leads with what the reading actually circles — restraint in software that teaches, why a thing moves the way it does, keeping the seams invisible, learning a platform the slow way, working in the open. Those are real and linked back to where they already live on the site.',
      'The specific books come one at a time, as they earn the space. The open slots are honest blanks in the same convention the uses page uses, not invented reading — the one part of this focus that is a promise rather than a claim.',
    ],
    to: '/reading',
    toLabel: 'See the shelf',
    staying: 0.66,
    stayNote:
      'The questions are decay-proof; the specific shelf is the opposite — deliberately unfinished, so this is the line to watch fill rather than trust as settled.',
  },
]

/**
 * The line between a focus that survives this page going stale and one that is
 * true only for this stretch. A focus at or above this reading is read as
 * "lasting"; below it, "passing" — the first lines to distrust once the dateline
 * is old. Kept as one named constant so the summary count and the per-row tint
 * can never disagree about where the line sits.
 */
export const STAYING_THRESHOLD = 0.6

/** A real focus (never a placeholder) that carries a staying reading. */
export interface StayingFocus {
  label: string
  title: string
  staying: number
  stayNote: string
  /** Derived: at or above the threshold, this focus is read as lasting. */
  lasting: boolean
}

/**
 * The honest "what survives the staleness" reading for the /now page, derived
 * live from NOW_ITEMS so it can never drift from the focuses themselves. Returns
 * the real focuses that carry a reading (placeholders and any unrated line are
 * dropped), ordered most-lasting first, plus the plain counts the summary line
 * reads out. Nothing is scored or invented here: `staying` is the by-feel value
 * already written on each item, and `lasting` is only that value compared to the
 * single shared threshold.
 */
export function getStayingReading(): {
  focuses: StayingFocus[]
  lasting: number
  passing: number
} {
  const focuses: StayingFocus[] = NOW_ITEMS.filter(
    (item): item is NowItem & { staying: number; stayNote: string } =>
      !item.placeholder && typeof item.staying === 'number' && !!item.stayNote,
  )
    .map((item) => ({
      label: item.label,
      title: item.title,
      staying: item.staying,
      stayNote: item.stayNote,
      lasting: item.staying >= STAYING_THRESHOLD,
    }))
    .sort((a, b) => b.staying - a.staying)

  const lasting = focuses.filter((f) => f.lasting).length
  return { focuses, lasting, passing: focuses.length - lasting }
}
