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
    title: 'Magnetic buttons gain depth and keep the transition',
    summary:
      'Motion: the pull tips the label deeper than its button, and internal CTAs route in-app instead of reloading the page.',
    tag: 'Motion',
  },
  {
    title: 'The r\u00e9sum\u00e9 builds section by section on scroll',
    summary:
      'Motion: the one-page CV lifts in block by block as you reach it, with an orientation rail that tracks where you are.',
    tag: 'Motion',
  },
  {
    title: 'The reading page now clears AA contrast',
    summary:
      'Polish: every faint label and value on the shelf page was lifted over the near-black to meet WCAG AA, hierarchy intact.',
    tag: 'Polish',
  },
  {
    title: 'The showreel can now play itself',
    summary:
      'Motion: a play/pause control dwells on each scene then advances, with a progress line that fills as it goes.',
    tag: 'Motion',
  },
  {
    title: 'The backdrop now keeps Berlin time',
    summary:
      'Motion: the site-wide aurora shifts hue with the Berlin hour \u2014 dim indigo at night, warm at dawn, bright at midday, amber at dusk.',
    tag: 'Motion',
  },
  {
    title: 'The site-map constellation now answers the keyboard',
    summary:
      'A11y: every star shows a lime focus ring when you Tab to it, the centre is reachable, and the focused star settles.',
    tag: 'Polish',
  },
  {
    title: 'The site index shows what your filter matched',
    summary:
      'Polish: filtered results mark the matched text in lime, and every label on the index now clears WCAG AA contrast.',
    tag: 'Polish',
  },
  {
    title: 'Source listings stop scrolling the phone sideways',
    summary:
      'A11y: the anatomy page holds at the screen edge on mobile, and Library and a Range page fixed their heading order.',
    tag: 'Polish',
  },
  {
    title: 'The type specimen\u2019s glyphs open for inspection',
    summary:
      'Motion: click a glyph to see it huge in Fraunces with its real Unicode facts, and arrow through the whole set.',
    tag: 'Motion',
  },
  {
    title: 'The build log is skimmable: entries expand in place',
    summary:
      'Motion: 492 long entries now read as clamped previews with a Read the full entry toggle, and a one-click Expand all.',
    tag: 'Motion',
  },
]
