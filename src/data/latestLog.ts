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
    title: 'The Work page is bigger than one product',
    summary:
      'A new band opens the Work page above the ledger: two shipped products, an open library of hand-built pieces, and five disciplines, each a live counter read from the real sources — stating in plain words that Guided is one part of the picture, not the frame.',
    tag: 'Page',
  },
  {
    title: 'A magnet that loses its magnetism',
    summary:
      'Ising — the 2D Ising model in the Playground\'s emergence cluster, run as live Metropolis Monte Carlo and, unlike the automata beside it, a system with a temperature. The field drifts slowly up and down through the critical point Onsager solved in 1944, so you watch domains condense out of noise as it cools and dissolve as it heats; a chip reads the phase and the net magnetisation straight off the spins. Press to seed a domain, drag to stir in heat.',
    tag: 'Component',
  },
  {
    title: 'The answers page became searchable',
    summary:
      'The questions people ask are a live index now, not a static list: search them, filter by topic, expand all, and deep-link straight to any answer with its own copy-link. Same honest answers, pulling you outward into the rest of the site.',
    tag: 'Page',
  },
  {
    title: 'A seismograph that writes the ground',
    summary:
      'Helicorder — the paper-drum seismograph in the signal corner, the one display there that writes rather than sweeps. A synthesised microtremor stacks into scrolling lanes, newest at the bottom, with random quakes rolling through; press the drum to shake the ground yourself and the lime-stamped shock creeps up the record as it scrolls.',
    tag: 'Component',
  },
  {
    title: 'A sashiko cloth that falls into loops',
    summary:
      'Hitomezashi — a Japanese running-stitch field decided by two rows of coin flips, one bit per thread-line. Because the segments meeting at every crossing differ in parity, each interior vertex gets exactly two stitches, so the random bits always resolve into closed, non-crossing loops: order as a theorem. One thread re-stitches every beat; the pointer warms the stitches to lime.',
    tag: 'Component',
  },
  {
    title: 'A chain drive you can watch the ratio in',
    summary:
      'A roller chain carrying rotation from a big sprocket to a small cog, beside the four-bar and the Geneva in the mechanism corner. One lime-tagged link travels the loop at a steady pace while the two sprockets spin at different rates, so the ratio is visible, not asserted. Exact tangent-and-wrap geometry; swap the cog to change it.',
    tag: 'Component',
  },
  {
    title: 'An arcade for the hand-built games',
    summary:
      'A new page that gathers nine games I wrote from scratch — Simon, Lights Out, Mastermind, Minesweeper, a nonogram, tic-tac-toe, a slide puzzle, 2048, peg solitaire — out of the deep Playground and into one place to actually play. Pick a cabinet, cycle by keyboard, only the active game runs. 37 pages now.',
    tag: 'Page',
  },
  {
    title: 'The states nobody designs',
    summary:
      'A new page on the interface states most work ships as an afterthought — hover, focus, press, loading, empty, error, done. Four live, hand-built specimens you drive, each with the plain reason the small moment matters. It is about the craft under all the work, not any one piece of it. 36 pages now.',
    tag: 'Page',
  },
  {
    title: 'A ferrofluid that spikes toward your pointer',
    summary:
      "Ferrofluid — a new pointer field beside MetaBalls. Your pointer is the magnet: move it over the pool and the surface breaks into sharp liquid peaks, the real Rosensweig instability, pressing pulls them higher. Gooey-filter metaballs weld each spike's chain into one necking body, and only the tall tips tip into lime.",
    tag: 'Component',
  },
  {
    title: 'The terminal grows up into a real shell',
    summary:
      "Tab now completes to the longest shared prefix and echoes the rest on a tie; an unknown command offers the nearest real one by edit distance. New verbs too — history, a now that reads the real focus data, and a neofetch card whose figures come straight from the site's own live counts.",
    tag: 'Polish',
  },
]
