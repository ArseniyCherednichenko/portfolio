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
    title: 'Four pages that no longer scroll sideways on a phone',
    summary:
      'A 390px audit: the reel gained its missing h1, and Bio, Contact and Wander stopped drifting past the screen edge.',
    tag: 'Polish',
  },
  {
    title: 'Three more of the questions people actually ask',
    summary:
      'The answers page grows to thirteen: is this a playground, can you really read the code, and what am I on now.',
    tag: 'Page',
  },
  {
    title: 'Open dialogs now keep the keyboard, and hand it back',
    summary:
      'The command menu, finder, lightbox and mobile menu trap Tab while open and return focus to whatever opened them.',
    tag: 'Polish',
  },
  {
    title: 'The command menu now reads right to a screen reader',
    summary:
      'Cmd+K announces which result is active, and Home and End jump to the first or last match, matching the site\u2019s other menus.',
    tag: 'Polish',
  },
  {
    title: 'A lamp that can only light what no wall hides',
    summary:
      'A new piece: a light casts hard shadows by raycasting to every corner. Move the cursor and the shadows swing.',
    tag: 'Component',
  },
  {
    title: 'Three more of the calls behind this site',
    summary:
      'The decisions page gains three honest trade-offs: chosen libraries, seeded randomness, and labelled blanks.',
    tag: 'Page',
  },
  {
    title: 'Points scattered evenly, yet with no grid to see',
    summary:
      'A new generative piece: an even-but-random scatter grows outward, no two points ever closer than a set distance.',
    tag: 'Component',
  },
  {
    title: 'The playground toys hold steady when a frame slips',
    summary:
      'Hardened nine canvas pieces against a backward frame-time: their motion eases now refuse to run in reverse under load.',
    tag: 'Polish',
  },
  {
    title: 'The tumbling solids survive a stuttering frame',
    summary:
      'Hunted a crash on the playground: a backward frame-time poisoned the Platonic solids. Clamped time, held the fade.',
    tag: 'Polish',
  },
  {
    title: 'A tree that cuts space to follow a moving crowd',
    summary:
      'A new piece: a quadtree rebuilds around drifting points every frame. Hover to range-query it, or herd the points.',
    tag: 'Component',
  },
]
