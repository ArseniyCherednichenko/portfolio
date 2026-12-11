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
  {
    title: 'A new essay: why I build toys',
    summary:
      'The writing grows: a Craft piece on why most of the playground has no reason to exist — the toy as the honest unit of practice, with no brief and nowhere to hide, and how the techniques trained on a kalimba or a pinball table feed the real work. About the craft, not any one product.',
    tag: 'Polish',
  },
  {
    title: 'The Status board now reads the day and the writing',
    summary:
      'The live instrument panel grew two tiles: a split-flap that flips the Berlin date over at local midnight with a day-progress meter ticking beneath it, and a counter rolling the published-essay count and total reading minutes into the board. A page about the person and the craft, read off honest live data, not any one product.',
    tag: 'Polish',
  },
  {
    title: 'The Decisions page: fourteen calls, now filterable',
    summary:
      'The honest trade-offs page grew to fourteen real calls made building this site — content kept as data not baked into views, no analytics or tracking of any kind, and self-hosting only the display serif while body text borrows a system sans. An area filter above the index narrows the growing list by the kind of call, with live per-area counts. Judgement, not any one product.',
    tag: 'Polish',
  },
  {
    title: 'A new essay: the names are half the work',
    summary:
      'The writing grows: a Craft piece on naming — why every component here is named for the real thing it is, a linkage after the engineer who drew it, a curve after the problem it solves, and why a vague name is usually a bug you have not found yet. About the craft, not any one product.',
    tag: 'Polish',
  },
  {
    title: 'A new essay: the discipline of one accent',
    summary:
      'The writing grows: a Craft piece on why the whole site is near-black, off-white, and one lime green — and why spending that colour everywhere would make it worthless. Restraint as the rule that keeps it calm. About the craft, not any one product.',
    tag: 'Polish',
  },
  {
    title: 'A Mancala board you can play',
    summary:
      'The oldest board game there is, rebuilt from scratch — and the Playground\'s first two-sided game of position, where everything else is a thing you act on alone. Sow a cup of seeds counter-clockwise, land in your store to move again, land in an empty cup to capture across the board. Play the simple greedy opponent or a friend. Enforced by one honest rule set that can\'t cheat.',
    tag: 'Component',
  },
]
