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
    title: 'The command palette can reach every page again',
    summary:
      'Two pages — the stack cross-section and the states tour — had quietly slipped out of Cmd+K: they lived in the index and the nav, but a visitor searching the palette could not find them. Rather than just adding the two rows, the page list now reads from one data table and a development-time guard cross-checks it against the site index, so it warns the moment a new page is unreachable. A fix to the thing that finds everything, with a trip-wire so it can never drift silently again.',
    tag: 'Polish',
  },
  {
    title: 'The Berlin page shows the year\'s long swing of light',
    summary:
      'The scene at the top of the page follows this hour; a new section zooms all the way out to the whole year. Twelve months of daylight, computed from the standard sunrise equation at Berlin\'s latitude rather than invented, drawn as a quiet read-only ribbon — a short grey window in December, an evening that runs on and on in June, about nine hours between them — with the current month picked out in lime so the page still sits in today. About the place the work is made from, not any one product.',
    tag: 'Page',
  },
  {
    title: 'The stack page lets you follow a request end to end',
    summary:
      'The cross-section shows the product\'s layers held still; now a companion trace sets them moving. Follow one read request down the spine from the surface you touch to the data it rests on, watch it turn once at Postgres where the row is read and not invented, then ride the answer back up through the contract and the client. A web/native toggle proves the page\'s one claim structurally: switch surfaces and the endpoints change, but the contract and data hops are the very same steps — one backend, two doors. Play it, or step it hop by hop. About the architecture one pair of hands holds, not any one product.',
    tag: 'Component',
  },
  {
    title: 'The bio page draws itself from its own facts',
    summary:
      'The fast facts are a copyable list; now they are also a shape. A new mark takes the same lines — name, city, role, the build, the stack, the two channels — and hashes each into a fixed point on a ring, then draws a closed glyph through them. The first generative instrument tied to the person rather than to abstract art, and honest by construction: there is no randomness anywhere in it, so reloading the page returns the exact same fingerprint, and toggling a fact off always reshapes it the same way. A proof the page is honest all the way down. About the person, not any one product.',
    tag: 'Component',
  },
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
]
