// Single source of truth for the /decisions page — "Calls" / "Decisions": the
// honest trade-offs behind this site, each stated as a thing chosen *over* a
// real alternative, with the reason and the cost both named out loud.
//
// WHY THIS PAGE EXISTS: the site says in several places *what* gets made (the
// /work projects), *how* a piece is made (/process), what it is made of
// (/library, /anatomy), and *what* the finished taste looks like (/taste,
// /states). None of those says the thing a portfolio about craft most owes a
// visitor and most sites hide: the judgement — the forks in the road where two
// reasonable options existed and one was taken on purpose, at a cost. This page
// is that judgement, and it de-centres any one product by design: every call
// here is a call made building this very site, checkable against the repo, so
// the page is its own evidence.
//
// HONESTY: every decision is real and verifiable in this repository. The "cost"
// line is not a humble-brag — it names a genuine thing given up, because a
// decision with no downside was never a decision. No metrics, no clients, no
// invented outcomes. The evidence link points at the place on the site where
// the call already proves out, so nothing rests on being taken at my word.

export interface Decision {
  /** Stable id for the deep-link anchor and selection state. */
  id: string
  /** Two-digit marker. */
  index: string
  /** Short editorial area label — the kind of call it is. */
  area: string
  /** The call taken, as a short noun phrase. */
  chose: string
  /** The real alternative passed over. */
  over: string
  /** One honest line, the claim in brief. */
  claim: string
  /** An honest paragraph on why the call went this way, in the real work. */
  body: string
  /** The genuine thing given up by choosing this. Never zero. */
  cost: string
  /** Where this call already proves out on the site, so it is checkable. */
  evidence?: { readonly label: string; readonly to: string }
}

// Ordered roughly from the most foundational call to the smallest, so reading
// top to bottom walks from the shape of the whole thing down to the details.
export const DECISIONS: readonly Decision[] = [
  {
    id: 'hand-built',
    index: '01',
    area: 'Scope',
    chose: 'Build every component by hand',
    over: 'A component library or UI kit',
    claim: 'Write it, do not install it.',
    body:
      'A portfolio about craft should be made with craft, so there is no template and no component library anywhere in it. The aurora, the cursor, the command palette, every card — each is a component written in this repo, not a drop-in. The point is that the site can be read as evidence: if it claims I care about motion and the small moments, it has to prove it in how it behaves, not borrow the proof from someone else.',
    cost:
      'It is far slower, and it is a large surface to keep correct — every component is mine to maintain, type, and keep accessible. A kit would have shipped a landing page in a weekend.',
    evidence: { label: 'The whole library, catalogued', to: '/library' },
  },
  {
    id: 'canvas-loop',
    index: '02',
    area: 'Architecture',
    chose: 'Heavy motion on one canvas and one loop',
    over: 'Animating through React state',
    claim: 'Keep the hot path off the render path.',
    body:
      'The ambient pieces — fields, particles, the generative scenes — do not animate by setting React state sixty times a second. They run on a single canvas and one requestAnimationFrame loop, capped for device pixel ratio and torn down on unmount, writing straight to the DOM or the canvas rather than through a re-render. It is the only honest way to keep the motion smooth without making the machine pay for a React tree it does not need.',
    cost:
      'It is more imperative code to get right by hand: refs, cleanup, and effects that must not leak a running loop. The declarative version reads more cleanly — it just stutters.',
    evidence: { label: 'The counter that writes to the node', to: '/anatomy' },
  },
  {
    id: 'reduced-motion',
    index: '03',
    area: 'Access',
    chose: 'A designed calm state for reduced motion',
    over: 'A degraded or frozen fallback',
    claim: 'The still version is built, not faked.',
    body:
      'Every animated piece defers to prefers-reduced-motion, and it defers to a state that was designed rather than one that was switched off. A sweeping instrument rests at a readable position; a field paints one calm frame and holds it; a crossfade becomes a plain fade, never a jump. The reduced-motion path is a finished second design, because an interface that only works when it is allowed to move is only half-built.',
    cost:
      'Every motion component is effectively built twice — once moving, once still — and both have to be kept honest as the piece changes. It roughly doubles the care each one takes.',
    evidence: { label: 'The forgotten states, live', to: '/states' },
  },
  {
    id: 'two-faces',
    index: '04',
    area: 'Type',
    chose: 'Two faces — a serif for display, a sans for text',
    over: 'A single all-sans type system',
    claim: 'Fraunces announces; Inter explains.',
    body:
      'Headlines are set in Fraunces, a self-hosted variable serif, while body and interface stay in Inter. A site’s voice lives in its letterforms before a reader has parsed a word, and one display serif held against one quiet sans carries more feeling than a wall of the same sans at different sizes ever could. The optical-size axis tracks the rendered size, so a headline is a real display cut, not just big body text.',
    cost:
      'A variable font is a real file to ship, subset, and preload so headlines do not flash — weight that an all-system-font stack would never carry. Restraint has to be enforced so two faces never become three.',
    evidence: { label: 'Both faces, up close', to: '/specimen' },
  },
  {
    id: 'one-accent',
    index: '05',
    area: 'Design',
    chose: 'One accent — lime on near-black',
    over: 'A broader palette',
    claim: 'Use the colour sparingly, so it still means something.',
    body:
      'There is exactly one accent on the whole site, a single lime against near-black, and it is spent carefully — on the thing that matters most in a given view and little else. A palette gives you an easy lever for hierarchy and mood; one accent takes that lever away on purpose, which forces the hierarchy to be carried by type, space, and weight instead, where it is more durable.',
    cost:
      'No colour-coding to lean on. Everything that a second or third hue would have separated has to be separated some other way, which is more work and leaves less margin for a lazy call.',
    evidence: { label: 'The language, token by token', to: '/design' },
  },
  {
    id: 'code-split',
    index: '06',
    area: 'Architecture',
    chose: 'Code-split routes, eager home only',
    over: 'Shipping the whole site in one bundle',
    claim: 'First paint should not pay for every page.',
    body:
      'The landing page ships in the initial bundle so it never shows a loading flash; every other route is code-split into its own chunk and streamed in on navigation. The Playground alone pulls in most of the experiment components, so folding it into the entry would make the first paint carry the weight of a page most visitors never open. Lean on arrival, and the rest arrives when it is asked for.',
    cost:
      'A brief suspense boundary on the first visit to each route, and more care about what the eager chunk is allowed to import, so a shared module cannot quietly drag a whole page into the entry.',
    evidence: { label: 'How the site is built', to: '/colophon' },
  },
  {
    id: 'derived-counts',
    index: '07',
    area: 'Honesty',
    chose: 'Counts derived from one source of truth',
    over: 'Numbers typed onto each page',
    claim: 'A figure can only move when the thing it counts does.',
    body:
      'The component count, the page count, the figures on the Work band and the Numbers page are not written by hand on the pages that show them. They are read from one source and derived from the real data — the length of a list, the entries in an index — so a number on the site can only change when the thing it describes actually changes, and can never quietly drift ahead of or behind the repo.',
    cost:
      'It is plumbing with no visible payoff until something would otherwise have gone stale: a small, dull discipline to set up and keep, for a correctness nobody will ever notice holding.',
    evidence: { label: 'The whole site, counted', to: '/numbers' },
  },
  {
    id: 'in-the-open',
    index: '08',
    area: 'Scope',
    chose: 'Ship small, often, and in the open',
    over: 'A big, finished reveal',
    claim: 'The making is part of the work.',
    body:
      'The site is public on GitHub and grows most days, one coherent, self-contained improvement at a time, rather than being held back for a single polished launch. Real work shipped beats a perfect plan, and shipping in the open makes the process as readable as the result — the commit history and the changelog are honest by design, so how the work is made is on show, not just what was made.',
    cost:
      'The rough edges are visible too. Nothing gets the flattering gloss of a held-back reveal; an unfinished day is an unfinished day in public, and the whole arc is open to read, warts and all.',
    evidence: { label: 'The build log, in the open', to: '/changelog' },
  },
  {
    id: 'strict-types',
    index: '09',
    area: 'Rigor',
    chose: 'TypeScript in strict mode, no escape hatches',
    over: 'Loose types to move faster',
    claim: 'Let the compiler catch what a review would miss.',
    body:
      'The whole site is written in strict TypeScript, and the easy outs — a stray any, a non-null assertion to quiet an error, a module left untyped — are treated as bugs rather than shortcuts. Types are not paperwork here; they are the first reader of the code, and the one that never gets tired. A component whose props describe exactly what it accepts is a component that cannot be misused by the next page that reaches for it, which on a surface this large is the difference between a change being safe and being a guess.',
    cost:
      'Some things take longer to express than they would in a language that shrugs — a genuinely dynamic shape has to be modelled rather than waved through, and the occasional honest cast has to be written out and justified rather than hidden.',
    evidence: { label: 'The stack it is built on', to: '/stack' },
  },
  {
    id: 'keyboard-parity',
    index: '10',
    area: 'Access',
    chose: 'Full keyboard and screen-reader parity for every interactive piece',
    over: 'Mouse-first now, accessibility patched on later',
    claim: 'If it only works with a mouse, it is not finished.',
    body:
      'Every interactive thing on the site is built to be driven by the keyboard and read by assistive tech from the start, not retrofitted once it looked right with a pointer. The index on this very page is a real tablist with a roving focus, arrow keys, and Home/End; the command palette, the menus, the steppers all carry the same discipline — proper roles, managed focus, visible focus rings. Accessibility added at the end is a layer of apologies; built in from the first line, it is just how the thing works.',
    cost:
      'Every widget carries ARIA wiring and keyboard handlers that a mouse-only build simply skips, and each one has to be tested the slow way — tabbed through, read aloud — not just clicked.',
    evidence: { label: 'The keyboard map, in full', to: '/keyboard' },
  },
  {
    id: 'linkable-state',
    index: '11',
    area: 'Interaction',
    chose: 'State you can link to',
    over: 'State that vanishes on reload',
    claim: 'An address for anything worth returning to.',
    body:
      'When a view has a meaningful state — a decision picked here, an open essay, a principle in focus, an answer expanded — that state is written into the URL, usually as a hash set with replaceState so the page never jumps. The result is that anything worth coming back to can be linked to directly and restored on load, so the site behaves like a set of real places rather than one page that forgets itself the moment you leave. The deep-link you could share for this exact decision is the whole idea, made small.',
    cost:
      'Every such piece carries the plumbing to read its state back out of the URL on mount and keep the two in step as it changes — a quiet tax on components that would otherwise just hold their state and forget it.',
    evidence: { label: 'The answers, each addressable', to: '/answers' },
  },
  {
    id: 'content-as-data',
    index: '12',
    area: 'Architecture',
    chose: 'Content kept as typed data, apart from the views',
    over: 'Copy baked straight into the components',
    claim: 'Pages are views; the words live in data.',
    body:
      'The real content of the site — the projects, the decisions on this very page, the essays, the now-list, the library catalogue — lives in a set of typed data files, each a single source of truth, separate from the pages that render them. A page is a view over data, not a wall of hardcoded copy, so the same facts can drive a feed, a count, and a detail view at once and never fall out of step. Editing a decision means editing one typed record, not hunting through markup for the place the sentence was pasted.',
    cost:
      'A layer of indirection for everything, and a schema to design up front before a word is written; a one-off page would be quicker to throw together as plain markup. The discipline only starts paying back at the scale this site reached.',
    evidence: { label: 'A component, taken apart', to: '/anatomy' },
  },
  {
    id: 'no-tracking',
    index: '13',
    area: 'Honesty',
    chose: 'No analytics, no tracking, no cookie banner',
    over: 'Measuring every visit',
    claim: 'Nobody is counting you here.',
    body:
      'The site ships no analytics script, no tag manager, and no cookie banner — because there is no cookie to ask you to consent to. A portfolio does not need to know who read it. The usual tracking buys nothing the work needs and costs plenty quietly: a third-party script on every page, a consent wall in everyone’s way, and a record of a stranger’s visit kept somewhere they never agreed to. The honest signal that the site landed is that someone gets in touch, not that a dashboard fills up.',
    cost:
      'No funnel, no heatmap, no idea which page is read most or where a visitor gives up. Every read on what is working rests on the work itself and on what people actually say, never on a number.',
    evidence: { label: 'How the site is built', to: '/colophon' },
  },
  {
    id: 'self-host-serif',
    index: '14',
    area: 'Craft',
    chose: 'Self-host the one display serif; let body text fall to a system sans',
    over: 'Loading both faces from a web-font CDN',
    claim: 'Preload the serif; borrow the system sans.',
    body:
      'Fraunces, the display serif, is the one face that has to be exactly right, so it is self-hosted as a subset variable file and preloaded — no third-party request anywhere on the critical path. The body face is named Inter but carries a full system-sans fallback and no web-font download at all, so body copy paints instantly in a close system face for everyone, and the only font the network ever fetches is the one whose exact shapes actually carry the voice. One face earns its bytes; the other borrows what the device already has.',
    cost:
      'Body text is not pixel-identical for every visitor — someone without Inter installed reads a near-neighbour system sans instead. That is the deliberate trade: perfect body type everywhere would mean shipping and blocking on a second font the page reads fine without.',
    evidence: { label: 'Both faces, up close', to: '/specimen' },
  },
  {
    id: 'load-bearing-deps',
    index: '15',
    area: 'Scope',
    chose: 'Lean on a few load-bearing libraries, hand-build the rest',
    over: 'Either zero dependencies or a full framework',
    claim: 'Borrow the runtime; write the interface.',
    body:
      'The runtime rests on a short list — React for the component model, React Router for the URL, Framer Motion for the spring physics — and almost nothing else; every piece of interface above them is written in this repo. “Build it by hand” was never a vow to reinvent a rendering library or a physics solver from first principles — that is not craft, it is pride. The line is drawn at the few load-bearing primitives a lifetime of effort would not improve on, and everything expressive above them — the components, the motion choices, the layout — is mine.',
    cost:
      'A handful of dependencies to track, update, and trust, and a judgement call at every fork about which side of the line a problem falls on — a rule with a grey edge rather than a clean “never install anything.”',
    evidence: { label: 'The open-source shoulders', to: '/thanks' },
  },
  {
    id: 'seeded-random',
    index: '16',
    area: 'Craft',
    chose: 'Seeded, reproducible randomness in the generative work',
    over: 'Reaching for Math.random wherever a piece needs chance',
    claim: 'The same seed always draws the same thing.',
    body:
      'The generative pieces — the fields, the posters, the scattered points — never call the language’s built-in Math.random. Each runs on a small seeded generator, so a given seed always redraws the exact same frame, and the still a moving piece settles to under reduced motion is a chosen, stable image rather than whatever the dice happened to roll on that paint. Chance you cannot reproduce is chance you cannot compose with or debug; a seed turns a random-looking result into a deterministic one you can return to, link to, and trust to look the same tomorrow.',
    cost:
      'Every generative component carries its own generator and has to thread a seed through, instead of reaching for the one already in the language, and genuine entropy — a thing meant to differ on every run — has to be opted into on purpose rather than being the default.',
    evidence: { label: 'A poster, reproducible from its seed', to: '/studio' },
  },
  {
    id: 'honest-placeholders',
    index: '17',
    area: 'Honesty',
    chose: 'Mark the blanks honestly where real content is not ready',
    over: 'Filling the gaps with plausible invented detail',
    claim: 'An empty slot is labelled, never faked.',
    body:
      'Where a section is built to hold real content that does not exist yet — books not yet on the shelf, a focus not yet written up — the gap renders as a visible “to fill in” slot rather than being papered over with a convincing invention. It would be trivial to fabricate a reading list or a testimonial that reads well; it would also be a lie, and a portfolio that lies about the small things has given a visitor no reason to believe the large ones. A labelled blank is an honest promise to fill it in; invented filler is only a quieter kind of dishonesty.',
    cost:
      'The site shows its unfinished edges in plain sight — a shelf with open slots reads as less “complete” than one padded with made-up titles would, and the honest version asks a visitor to accept a visible gap where a fake could have hidden it.',
    evidence: { label: 'The shelf, with its slots left honest', to: '/reading' },
  },
]

export const DECISION_COUNT = DECISIONS.length
