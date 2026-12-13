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
    title: 'The craft page lets you hold the easing curve still',
    summary:
      'The motion notes already play the signature curve at speed; a new companion demo stops it and hands you the play head. Stand anywhere in the move and read the gap between the clock and the output — the lesson you just felt, now a number: at a fifth of the time, the eased distance is already three-quarters done. The first scrubbable instrument on the site, a new kind alongside the spectrums, and honest by construction — the curve is the real cubic-bezier this whole site is built on, no invented metric. About the craft, not any one product.',
    tag: 'Motion',
  },
  {
    title: 'The taste page turns the labels off and tests you',
    summary:
      'The page proved its thesis with one switch, then let you rebuild the care choice by choice. Now it takes the labels away: two unmarked versions of the same small interface, no order you can trust, and you have to commit a gut call for which feels more considered before anything is revealed. Then it names the one that shipped, shows the honest note behind the delta, and keeps a tally of how often your eye matched mine. A new kind of instrument — the measured gap between a visitor and me, not a spectrum to drag. About the craft, not any one product.',
    tag: 'Component',
  },
  {
    title: 'The taste page lets you build the care back',
    summary:
      'The page proved its thesis with one switch — plain on the left, considered on the right. But considered is never one decision, so a new instrument takes the humble button and lets you rebuild it choice by choice: weight and shape, the accent fill, a hint of depth, the hover lift, the press, a keyboard focus ring, the easing curve. Each is wired straight into one live button; tick them in any order and watch the care accrue, or strip them off and feel which one you miss. About the craft, not any one product.',
    tag: 'Component',
  },
  {
    title: 'The states page draws the rollback nobody designs',
    summary:
      'The tour of interface states most work ships as an afterthought grew a fifth live specimen: an optimistic toggle that commits the instant you touch it, then has to live with the answer. Pick what the server does and drive both paths — the free win, and the state almost everyone skips, the honest rollback that slides the switch back to exactly where it was and admits the change did not stick rather than sitting in a lie. About the fabric under all the work, not any one product.',
    tag: 'Component',
  },
  {
    title: 'The now page says which of it will outlast the date',
    summary:
      'A now page is honest because it decays. So a new "What survives the staleness" reading places each current focus, by feel, on a spectrum from true only this stretch to true long past this revision — the open workbench and Guided near the lasting end, the iOS push and school down where the lines expire first. It de-centres Guided by construction: the most decay-proof thing on the page is a practice, not a product. Self-awareness, not any one project.',
    tag: 'Component',
  },
  {
    title: 'The range now says where I actually stand',
    summary:
      'The page argues the five disciplines are real; a new "Where I stand" section refuses to flatten them into one confident line. An honest footing ladder groups them by how settled I am — two home ground, two fluent, one still learning — drawn straight from each discipline\'s own admission, with the rung made visible as pips and wired to the same selection as the rest of the page. Self-awareness, not any one product.',
    tag: 'Component',
  },
  {
    title: 'The principles page admits what each one costs',
    summary:
      'The manifesto states eight beliefs; a new section says the harder thing — a principle only counts if you keep it when it is expensive. Pick a belief to read the honest pull against it (ship vs sweat, breadth vs depth, build-by-hand vs speed) and how I hold it anyway. Self-awareness about trade-offs, not any one product.',
    tag: 'Component',
  },
  {
    title: 'The range now says how its disciplines meet',
    summary:
      'The five disciplines were drawn as a web; now the site says what each connection is. An honest overlaps table (motion inside the frontend, the iOS app and web on one shared backend, the tutor reaching a student only through the interface) feeds the detail pages\' "leans on" cards and a new "Where they meet" section on the range overview. No invented synergy, only the joins the work already has.',
    tag: 'Polish',
  },
  {
    title: 'The journey page admits the line was never straight',
    summary:
      'A new section glosses the clean spine it draws: one route that morphs between how it felt (a tangled line that loops and doubles back) and how it reads now (a steady rise), sharing a pinned start and now. Pull it between the two readings. An honest shape for learning by building, not any one product.',
    tag: 'Motion',
  },
  {
    title: 'The changelog now shows its own shape',
    summary:
      'An overview sits atop the build log: one proportioned bar of every entry by kind — components, pages, motion, polish, plumbing — derived straight from the chapters so it can never drift, and doubling as a filter that drives the same selection as the tabs. The craft of the site itself, made legible at a glance, not any one product.',
    tag: 'Component',
  },
]
