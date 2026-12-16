// Single source of truth for the site's own honest counts.
//
// These describe what actually ships in this repo — the count of hand-built
// components in `src/components`, the number of real routed pages, and a few
// figures that state the site's making-by-hand ethos plainly. The daily
// routine keeps COMPONENT_COUNT and PAGE_COUNT current as the site grows.
//
// Kept in `data/` (not on a page) so the eager Home chunk can read the counts
// without pulling a whole page component into its bundle. Pages that showed
// these numbers first (Colophon, Contents, Changelog) re-import from here.

import { ALL_CONTENT_ENTRIES } from './contents'

/** Hand-built components in `src/components`. Nothing off the shelf. This is
 * the literal count of files there, catalogued one by one on the /library
 * page (LIBRARY in src/data/library.ts) — keep the two in step. Still a plain
 * literal on purpose: the full LIBRARY catalogue lives in a lazy, /library-only
 * chunk, so deriving this from `LIBRARY_COUNT` would drag that whole table into
 * the eager Home bundle. Instead a dev-only invariant in `library.ts` fails
 * loudly if this ever drifts from the real catalogue total. */
export const COMPONENT_COUNT = 424

/** Distinct top-level routed pages the site serves — each with its own custom
 * layout and deep-linkable. This is exactly the set the /contents index
 * enumerates, so it is *derived* from that index (CONTENTS in
 * src/data/contents.ts) and can never drift behind it: the Numbers radar
 * partitions the same index by section, so the two are now equal by
 * construction. Excludes the parameterized detail templates (work/:slug,
 * writing/:slug, range/:id — one layout, many instances) and the 404 fallback,
 * which are routes but not pages in their own right. Deriving this is free for
 * the eager Home chunk: the CONTENTS table is already in that chunk (the
 * always-on shell renders Nav -> NavMenu, which reads it), so the earlier
 * reason to hand-maintain a literal here no longer holds — and that literal had
 * in fact drifted one behind the real page set. */
export const PAGE_COUNT = ALL_CONTENT_ENTRIES.length

export interface SiteStat {
  value: number
  /** e.g. "+" to read as "at least". */
  suffix?: string
  label: string
  /** One honest line under the figure. */
  detail: string
  /** An internal route to the page that *is* the proof of this figure, if one
   * exists — so the number can double as a way in rather than a bare claim.
   * Only set where the destination genuinely backs the count. */
  to?: string
  /** Short label for that doorway, e.g. "Browse the library". */
  toLabel?: string
}

// The workbench, stated in numbers. Every figure here is literally true of this
// repository — no vanity metrics, no invented reach. The point they make
// together is the site's whole thesis: it is made, not assembled.
export const SITE_STATS: SiteStat[] = [
  {
    value: COMPONENT_COUNT,
    suffix: '+',
    label: 'Hand-built components',
    detail: 'The aurora, the cursor, every card — written here, not installed.',
    to: '/library',
    toLabel: 'Browse the library',
  },
  {
    value: PAGE_COUNT,
    label: 'Pages, each its own',
    detail: 'Real routes and custom layouts, every one deep-linkable.',
    to: '/contents',
    toLabel: 'See every page',
  },
  {
    value: 0,
    label: 'Off-the-shelf UI kits',
    detail: 'No template, no component library. Nothing pulled from a shelf.',
  },
  {
    value: 1,
    label: 'Pair of hands',
    detail: 'Design, motion, and code — the whole site, built solo.',
  },
]
