// Single source for the /contents page — an editorial table of contents for the
// whole site. Every entry points at a real route with an honest, one-line
// description. Grouped into named sections so the breadth reads as a publication
// about the work, not a flat link list. Keep paths and copy in sync with the
// router (src/App.tsx), the command palette, and the go-chords in Keyboard.tsx.

export interface ContentEntry {
  /** Route path, e.g. "/about". */
  to: string
  /** Display title. */
  title: string
  /** One honest line about what lives there. */
  blurb: string
  /** Keyboard go-chord destination key, if it has one (tap `g` then this). */
  chord?: string
}

export interface ContentSection {
  /** Short editorial label for the group. */
  label: string
  /** A sentence framing the section. */
  intro: string
  entries: ContentEntry[]
}

export const CONTENTS: ContentSection[] = [
  {
    label: 'Start',
    intro: 'Who I am and what I am doing right now.',
    entries: [
      { to: '/', title: 'Home', blurb: 'The landing page — the hero, the range, the work.', chord: 'h' },
      { to: '/start', title: 'Start here', blurb: 'New to the site? Four honest paths in, by whatever brought you.' },
      { to: '/about', title: 'About', blurb: 'The story, the path, the principles behind the work.', chord: 'a' },
      { to: '/journey', title: 'The way here', blurb: 'The through-line of how the work gets made, drawn as a path you walk by scrolling.' },
      { to: '/now', title: 'Now', blurb: 'What I am focused on, learning, and building this season.', chord: 'n' },
      { to: '/status', title: 'Status', blurb: 'A live instrument panel — the local hour, a soft sense of whether I am around, and the growing shape of the work.' },
      { to: '/berlin', title: 'From Berlin', blurb: 'The place the work is made from — a living scene that follows the real local hour.' },
      { to: '/uses', title: 'Uses', blurb: 'The setup behind the work — the everyday stack and the desk it happens at.', chord: 'u' },
    ],
  },
  {
    label: 'Work',
    intro: 'The projects, and the thinking underneath them.',
    entries: [
      { to: '/work', title: 'Work', blurb: 'Every project as an animated ledger, each with its own case study.', chord: 'w' },
      { to: '/range', title: 'The range', blurb: 'The five disciplines I work across — each one now its own deep-linkable page.' },
      { to: '/stack', title: 'The stack', blurb: 'One product in cross-section — the interface down to the data, and the native app on the same backend. The systems view of the range.' },
    ],
  },
  {
    label: 'Craft',
    intro: 'How the work is made, and the tools that make it.',
    entries: [
      { to: '/process', title: 'In the making', blurb: 'The loop every piece runs through — understand, sketch, prototype, build, refine, ship — and back again. The method under the work.' },
      { to: '/playground', title: 'Playground', blurb: 'A live gallery of motion experiments you can poke at.', chord: 'p' },
      { to: '/collections', title: 'Collections', blurb: 'A shorter way into the Playground — favourite pieces, grouped by taste, each with a line on why.' },
      { to: '/reel', title: 'The reel', blurb: 'A full-screen showreel — hand-built scenes, a point of view, and a play button.', chord: 'e' },
      { to: '/studio', title: 'The studio', blurb: 'Make a generative poster and take it away — motif, palette, and seed, all in the URL.' },
      { to: '/toolkit', title: 'Toolkit', blurb: 'The stack and the tools, and how I actually reach for them.', chord: 't' },
      { to: '/craft', title: 'On motion', blurb: 'Notes on animation craft, each one playable in place.', chord: 'm' },
      { to: '/anatomy', title: 'Anatomy', blurb: 'Read the source — a few hand-built components running live beside their exact code, pulled verbatim from the repo.' },
      { to: '/decisions', title: 'Decisions', blurb: 'The honest trade-offs behind the site — each call chosen over a real alternative, with its reason and its cost, all checkable against the repo.' },
      { to: '/taste', title: 'Taste', blurb: 'The same interface, plain and considered — the care shown as the delta.', chord: 'f' },
      { to: '/states', title: 'States', blurb: 'The interface states most work forgets — hover, focus, press, loading, empty, error, done — each a live specimen with the reason it matters.' },
      { to: '/design', title: 'Design language', blurb: 'A living style guide — palette, type, and motion, each token copyable.', chord: 'd' },
      { to: '/specimen', title: 'Type specimen', blurb: 'The type up close — drive the variable Fraunces axes and set your own words.' },
      { to: '/library', title: 'The library', blurb: 'Every hand-built component, catalogued and searchable.', chord: 'y' },
      { to: '/contents', title: 'Contents', blurb: 'This index — the whole site as an editorial table of contents, every page grouped and described in a line.' },
      { to: '/numbers', title: 'By the numbers', blurb: 'The whole site counted — components, pages, and the shape of the work.', chord: '0' },
      { to: '/colophon', title: 'Colophon', blurb: 'How this site is built, down to the fonts and the counts.', chord: 'l' },
      { to: '/thanks', title: 'With thanks', blurb: 'The open-source software, type, and galleries this site stands on and learns from.' },
    ],
  },
  {
    label: 'Words',
    intro: 'Writing, and answers to what people tend to ask.',
    entries: [
      { to: '/principles', title: 'Principles', blurb: 'The manifesto — eight beliefs behind how the work gets made.', chord: 'v' },
      { to: '/writing', title: 'Writing', blurb: 'Notes and essays, honestly still in progress.', chord: 'j' },
      { to: '/reading', title: 'Reading', blurb: 'The shelf — the questions the reading circles, and the specific titles still filling in the open.' },
      { to: '/answers', title: 'Answers', blurb: 'The questions people ask, answered plainly.', chord: 'q' },
    ],
  },
  {
    label: 'Reach',
    intro: 'Ways to get in touch, and the short version of the CV.',
    entries: [
      { to: '/contact', title: 'Contact', blurb: 'Reach me — email, availability, and where else I am.', chord: 'c' },
      { to: '/resume', title: 'Résumé', blurb: 'A one-page CV, laid out to print cleanly.', chord: 'r' },
      { to: '/bio', title: 'Bio', blurb: 'The short version — copyable bios and fast facts, for when someone needs to introduce me.', chord: 'o' },
    ],
  },
  {
    label: 'Play',
    intro: 'The site turned inside out, for the curious.',
    entries: [
      { to: '/arcade', title: 'The arcade', blurb: 'Nine games built from scratch — Simon, Lights Out, Mastermind, a nonogram, 2048 and more — gathered into one place to play.', chord: 'z' },
      { to: '/wander', title: 'Wander', blurb: 'Lose the map — the site deals you one real page at a time.' },
      { to: '/atlas', title: 'Atlas', blurb: 'The whole site as a living map — every page a star, drag to rearrange.', chord: 'k' },
      { to: '/terminal', title: 'Terminal', blurb: 'Drive the whole site by typing, like a real shell.', chord: 's' },
      { to: '/keyboard', title: 'Keyboard', blurb: 'A playable on-screen keyboard — the go-chords made visible, click any lit cap to travel.' },
      { to: '/changelog', title: 'Changelog', blurb: 'The build log, in honest chapters, filterable by kind.', chord: 'b' },
    ],
  },
]

/** Flat list of every entry, for filtering and counts. */
export const ALL_CONTENT_ENTRIES: ContentEntry[] = CONTENTS.flatMap((s) => s.entries)
