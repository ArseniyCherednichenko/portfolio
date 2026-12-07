// A compact, standalone list of the most recent build-log headlines, for the
// Home page's "In the open" section.
//
// Why its own tiny module and not derived from `changelog.ts`: the Home chunk
// ships eagerly, while the full Changelog page is lazy-loaded. If Home imported
// anything from `changelog.ts`, that (large) module would be shared with the
// eager entry and Rollup would hoist the whole log — every long entry string —
// into the initial bundle, undoing the code split. This file imports nothing
// heavy, so the headlines cost almost nothing up front.
//
// CONTRACT — keep this list tight and glanceable, because every string here
// ships in the eager landing bundle and renders as a headline on the home page:
//   • `title`   — a short, scannable name for the thing that shipped. Keep it
//                 under ~56 characters. NOT a paragraph. NOT the full changelog
//                 sentence. The full prose lives on /changelog.
//   • `summary` — one honest line of context, under ~120 characters.
//   • `tag`     — the kind chip, matching a KIND_META label in changelog.ts
//                 ('Page' | 'Component' | 'Motion' | 'Polish' | 'Infra').
//
// Newest first, kept to the ~10 most recent. When you prepend a new entry each
// run, drop the oldest so the list never grows unbounded and the landing page
// stays premium. If you catch yourself pasting a long changelog paragraph in
// here, stop: that belongs in `changelog.ts`, and a glanceable headline belongs
// here.

export interface LogHeadline {
  /** The short name of the thing that shipped. Under ~56 chars, never prose. */
  title: string
  /** One honest line of context. Under ~120 chars. */
  summary: string
  /** The kind label shown as a chip, matching KIND_META in changelog.ts. */
  tag: string
}

export const LATEST_LOG: LogHeadline[] = [
  {
    title: 'A new essay: no kit, every piece by hand',
    summary:
      'The writing grows: a Craft piece on why every component here is built from scratch over installing a UI kit — the understanding and the taste a kit quietly makes for you, and when I would still reach for one. About the craft, not any one product.',
    tag: 'Polish',
  },
  {
    title: 'A pinball table you can flick',
    summary:
      'The table-top bagatelle, built from scratch: a ball thrown fast under real gravity, bumpers that kick and score, and two flippers that hand the ball their own swing so a late flick fires it harder. The loud cousin of the Labyrinth — that one is patience, this one is timing. Charge the plunger, work the flippers, keep it off the drain. A plainly physical thing that belongs to no product.',
    tag: 'Component',
  },
  {
    title: 'A labyrinth you tip to play',
    summary:
      'The hand-held wooden maze, built from scratch: a steel ball you steer by leaning the whole board, never by touching it, with honest rolling physics and trap holes that punish a heavy hand. Pointer or arrow keys, a clock and a best time, fully keyboardable. The one toy here you can lose — and a plainly physical thing that belongs to no product.',
    tag: 'Component',
  },
  {
    title: 'A kalimba you can pluck',
    summary:
      'The African thumb piano, built from scratch as pure SVG: eleven tuned steel tongues, the lowest clamped in the middle the way the real instrument tunes itself, the scale zig-zagging outward. Press a tongue, drag to strum, or play it from the keys. Honest in pitch and timbre, and a plainly joyful thing that belongs to no product.',
    tag: 'Component',
  },
  {
    title: 'A composer that lands your words',
    summary:
      'The reply box every product ships, rebuilt with care: it grows with the text, shows the budget in a ring before you blow it, and lifts each message onto a thread rather than just clearing. The opposite of the Vanish input beside it. Craft, not any one product.',
    tag: 'Component',
  },
  {
    title: 'A LiteBrite you can light up',
    summary:
      'The backlit peg toy, rebuilt as a board you compose on: pick a bulb, press the holes, and the panel glows wherever you have been. The one drawing toy here that is additive and in colour — pure DOM, drag to paint, fully keyboardable. A step back toward the physical things the site is made of, not one more product.',
    tag: 'Component',
  },
  {
    title: 'A new essay: the states nobody screenshots',
    summary:
      'The writing grows: a Craft piece on the interface states most work forgets — hover, focus, pressed, loading, empty, error, done — and why the unglamorous ones are where the care lives. Every claim checkable against the live /states page. About the craft, not any one product.',
    tag: 'Polish',
  },
  {
    title: 'The nav learned to follow you',
    summary:
      'The floating nav that rides every page now carries one lime indicator that slides behind the link you are pointing at and settles onto the page you are on — and the pill firms up as content scrolls beneath it. A motion site should answer the cursor in the first place you look.',
    tag: 'Polish',
  },
  {
    title: 'The decisions behind the site',
    summary:
      'A new page about the judgement, not the output: the forks where two reasonable options existed and one was taken on purpose — hand-built over a kit, two faces over all-sans, counts derived over typed by hand — each with its honest cost named and checkable against the repo. 41 pages now.',
    tag: 'Page',
  },
  {
    title: 'The whole site, in the sitemap',
    summary:
      'Search engines were quietly missing six pages and every published essay — the sitemap was a hand-kept list that had drifted behind the site. It now derives every route from the site\'s own data: forty pages, the seven essays with their real publish dates, the case studies and the disciplines, with no list left to fall out of step. Dull, honest plumbing, so the writing that is not about any one product can actually be found.',
    tag: 'Infra',
  },
]
