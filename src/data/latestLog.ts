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
    title: 'Long essays now open with a contents index',
    summary:
      'Page: a published piece lists its own sections up front \u2014 see the shape, and jump straight to any part.',
    tag: 'Page',
  },
  {
    title: 'The r\u00e9sum\u00e9 rail lands below the nav, not behind it',
    summary:
      'Polish: jumping to a r\u00e9sum\u00e9 section tucked its heading under the nav; now it lands clear, like every other rail.',
    tag: 'Polish',
  },
  {
    title: 'A new essay: the motion you can turn off',
    summary:
      'Polish: reduced motion as a designed state \u2014 the still frame built first, not the wreckage left when motion is off.',
    tag: 'Polish',
  },
  {
    title: 'The terminal can reach every page by name',
    summary:
      'Polish: typing open now opens any of the site\u2019s pages \u2014 the list reads the index, so it can\u2019t drift from the router.',
    tag: 'Polish',
  },
  {
    title: 'A Newton\u2019s disc joins the Playground toys',
    summary:
      'Component: a colour-mixing top \u2014 spin it and seven spectral wedges blend to the single grey they average to.',
    tag: 'Component',
  },
  {
    title: 'Cmd+K now jumps to any essay, not just the index',
    summary:
      'Polish: every published essay is now a command-palette result \u2014 the same deep jump projects and disciplines already had.',
    tag: 'Polish',
  },
  {
    title: 'The go-to chord now shows every key on a pause',
    summary:
      'Motion: tap g and hesitate, and a sheet of all 26 page keys unfolds in place \u2014 the chord system, discoverable on any page.',
    tag: 'Motion',
  },
  {
    title: 'The breadcrumb trail now reads to crawlers too',
    summary:
      'Infra: each project, note and discipline page now ships its breadcrumb trail as schema.org data for search engines.',
    tag: 'Infra',
  },
  {
    title: 'The playable keyboard and clock fit any phone',
    summary:
      'Polish: the on-screen keyboard and the status clock were clipped off a phone\u2019s edge; both now stay in view, swipeable.',
    tag: 'Polish',
  },
  {
    title: 'The site case study counts its own scale, live',
    summary:
      'Polish: the case study said thirty pages; it now shows the live 42 and 430+ components, counting up as they arrive.',
    tag: 'Polish',
  },
]
