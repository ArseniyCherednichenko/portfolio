// Single source of truth for the /process page — "In the making": the loop
// Arseniy runs on any one piece of work, from the first question to shipping it
// in the open, and back again.
//
// WHY THIS PAGE EXISTS: the site says in several places *what* gets made (the
// /work projects), *what disciplines* carry across them (/range), and *how a
// product is shaped end to end* (/stack). None of those says how a single thing
// actually gets made — the repeatable method underneath all of it. This page is
// that method, and it de-centres any one product by design: the worked example
// is this very site, built commit by commit in exactly this loop, so the page
// proves itself just by existing.
//
// HONESTY: every stage is a real habit, not an invented process diagram. The
// lines restate things the rest of the site already demonstrates — prototype in
// code early (/craft), sweat the states nobody documents (/states, /taste),
// ship small and in the open (/changelog). The disciplines each stage leans on
// are referenced by id against data/disciplines.ts, so the accents and labels
// stay in step with the range. No metrics, no clients, no invented outcomes.
//
// THE LOOP IS THE POINT: the stages are drawn on a ring, not a line. Refine does
// not end the work — it feeds the next understanding, so the sixth stage returns
// to the first. A finished piece is where the next one starts.

export interface ProcessStage {
  /** Stable id for the deep-link anchor and selection state. */
  id: string
  /** Two-digit marker, 01 at the first question. */
  index: string
  /** The stage name, a verb — Understand, Sketch, … */
  name: string
  /** A short role label, e.g. "Before a line of code". */
  tag: string
  /** The one question this stage is really answering. */
  question: string
  /** One honest line framing what happens here. */
  lede: string
  /** An honest paragraph on what the stage looks like in the actual work. */
  body: string
  /** Truthful, concrete moves made at this stage — no metrics. */
  does: readonly string[]
  /** The disciplines (by id, from data/disciplines.ts) this stage leans on
   * most — the honest thread back to the range. */
  disciplines: readonly string[]
  /** Where to see this stage's habit holding up elsewhere on the site. */
  evidence?: { readonly label: string; readonly to: string }
}

// Ordered as the loop runs: the first question at the top, shipping at the
// bottom, and the arrow from Ship back to Understand closing the ring.
export const PROCESS_STAGES: readonly ProcessStage[] = [
  {
    id: 'understand',
    index: '01',
    name: 'Understand',
    tag: 'Before a line of code',
    question: 'What is this actually for?',
    lede: 'Find the real problem before reaching for a solution.',
    body:
      'Most of the work is deciding what the work is. I sit with the problem until it is small and specific — who it is for, what they feel at the moment it matters, and what the one thing is that has to be true. A sharp question is worth more than a clever answer, and it is the cheapest thing to change, so it changes here and nowhere later.',
    does: [
      'Narrow a vague ask down to one honest question',
      'Name who it is for and the moment it matters to them',
      'Decide what is out of scope, out loud',
    ],
    disciplines: ['ai'],
    evidence: { label: 'The principles behind it', to: '/principles' },
  },
  {
    id: 'sketch',
    index: '02',
    name: 'Sketch',
    tag: 'Low fidelity, on purpose',
    question: 'What is the rough shape?',
    lede: 'Get the structure wrong quickly, so it can get right cheaply.',
    body:
      'Before anything is precious, the shape gets roughed in — the hierarchy, the flow, where the eye goes first. Low fidelity is the point: a rough sketch invites being torn up, and a polished mock quietly resists it. I would rather throw away ten crude shapes than defend one pretty wrong one.',
    does: [
      'Block out hierarchy and flow before detail',
      'Hold fidelity low so the structure stays cheap to change',
      'Keep several shapes alive long enough to compare them',
    ],
    disciplines: ['motion'],
    evidence: { label: 'The taste behind the calls', to: '/taste' },
  },
  {
    id: 'prototype',
    index: '03',
    name: 'Prototype',
    tag: 'In code, early',
    question: 'How does it actually feel?',
    lede: 'Build the real thing rough, because feel cannot be judged in a static mock.',
    body:
      'Motion and timing are the whole of how an interface feels, and neither survives a flat picture. So the prototype is real code early — crude, throwaway, but moving — because the only honest way to know whether something feels right is to put it under the hand and try. This is the stage that decides whether the idea was any good.',
    does: [
      'Prototype in real code, moving, not in a static mock',
      'Judge timing and weight by hand, not by eye',
      'Let a bad feel kill an idea before it is built for real',
    ],
    disciplines: ['frontend', 'motion'],
    evidence: { label: 'Notes on motion, playable', to: '/craft' },
  },
  {
    id: 'build',
    index: '04',
    name: 'Build',
    tag: 'The whole stack',
    question: 'What holds it up?',
    lede: 'Make it real end to end — the surface, the systems, the data underneath.',
    body:
      'Once the feel is right, it gets built properly — the interface, the state it holds, the backend it rests on, and on the products that need it, the native app on the same foundation. Holding the whole stack in one head is deliberate: it is how the seams between the parts stay invisible, because no one hands them off.',
    does: [
      'Build the surface, the systems, and the data as one thing',
      'Keep strict types and composable parts from the start',
      'Share one source of truth across every surface',
    ],
    disciplines: ['frontend', 'backend', 'ios'],
    evidence: { label: 'One product in cross-section', to: '/stack' },
  },
  {
    id: 'refine',
    index: '05',
    name: 'Refine',
    tag: 'Where the care shows',
    question: 'What did everyone else forget?',
    lede: 'The empty, the loading, the just-tapped — the states nobody documents.',
    body:
      'Working is the floor, not the goal. The part that takes the longest and shows the most is the refinement: the empty state, the loading state, the error, the moment just after a tap. These are the states most work forgets, and they are exactly where an interface earns the word considered. Nobody can name this care, but everybody feels it.',
    does: [
      'Design the states most work skips — empty, loading, error, done',
      'Tune spacing, timing, and the small moments by feel',
      'Make every motion defer to reduced-motion',
    ],
    disciplines: ['motion', 'frontend'],
    evidence: { label: 'The forgotten states, live', to: '/states' },
  },
  {
    id: 'ship',
    index: '06',
    name: 'Ship',
    tag: 'Small, and in the open',
    question: 'Who gets to see it?',
    lede: 'Ship it small and visibly — then it feeds the next question.',
    body:
      'Real products beat perfect plans, so it ships — small, often, and in the open. This site is the plainest proof: it grows most days, one coherent commit at a time, so the making is as readable as the made thing. And shipping is never the end of the loop. What a real piece teaches is the first line of the next understanding, so the ring closes and starts again.',
    does: [
      'Ship small and often rather than big and late',
      'Keep the process visible — public, commit by commit',
      'Let what shipped sharpen the next question',
    ],
    disciplines: ['frontend'],
    evidence: { label: 'The build log, in the open', to: '/changelog' },
  },
]

export const PROCESS_STAGE_COUNT = PROCESS_STAGES.length
