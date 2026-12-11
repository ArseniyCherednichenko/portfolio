// Single source of truth for the /range page — the disciplines Arseniy works
// across. This is the honest counterweight to a Guided-only reading of the
// site: the product is one thing, but the craft spans the whole stack. The
// Home "Range" section names these five in a scrolling band; here each one gets
// room to breathe, with an honest account of what it means in practice and a
// link to real evidence elsewhere on the site.
//
// HONESTY: every practice line is something actually done, not aspirational.
// Tools are the real stack. Evidence links point at pages that already exist
// and genuinely demonstrate the discipline — no invented proof. The hand-built
// count is read live from stats.ts so the Motion discipline can never claim a
// figure the library has already outgrown.

import { COMPONENT_COUNT } from './stats'

export interface Discipline {
  id: string
  /** Short label, matches the Home Range band and the TrueFocus row. */
  tag: string
  /** Headline for the discipline. */
  title: string
  /** One-line framing. */
  lede: string
  /** An honest paragraph on what this looks like in the actual work. */
  body: string
  /** Concrete things done in this discipline — truthful, no metrics. */
  practices: readonly string[]
  /** The real tools reached for here. */
  tools: readonly string[]
  /** Where to see it on the site. `to` is a real in-app route. */
  evidence: { readonly label: string; readonly to: string }
  /** A per-discipline accent hex — a design token for the detail page's visual
   * identity, not a fact about the work. The house lime stays the site accent;
   * these only tint a discipline's own page. */
  accent: string
  /** The honest through-line for this discipline in a single line — a restated
   * pull-quote drawn from the body, used as the detail page's opening statement. */
  throughLine: string
  /** Other discipline ids this one genuinely leans on, for cross-linking the
   * detail pages. Honest structural relationships, not invented ones. */
  related: readonly string[]
  /** An honest self-assessment of how settled I am in this discipline. Not a
   * metric or a rating — a stance, drawn straight from the body copy's own
   * admissions (iOS is explicitly the one still being learned; motion and
   * frontend are the home turf). This is the counterweight to a CV that flattens
   * five disciplines into one confident line: a map of where I actually stand. */
  stance: 'home' | 'fluent' | 'learning'
  /** The honest sentence behind the stance — why it sits where it does. */
  footing: string
}

export const DISCIPLINES: readonly Discipline[] = [
  {
    id: 'frontend',
    tag: 'Frontend',
    title: 'Interfaces that feel right',
    lede: 'The part people touch, and the part they feel.',
    body: 'React and TypeScript, held to a high bar for how it feels rather than only how it looks. Strict types, composable components, and motion that earns its place instead of decorating. Most of what I ship is the surface a person actually reaches for, so I sweat the states nobody documents — the empty, the loading, the just-tapped.',
    practices: [
      'Component-driven React with strict TypeScript',
      'Accessible, keyboard-first interactions',
      'Motion that respects prefers-reduced-motion',
      'Design systems that stay consistent as they grow',
    ],
    tools: ['React', 'TypeScript', 'Tailwind', 'Framer Motion', 'Vite'],
    evidence: { label: 'See the Playground', to: '/playground' },
    accent: '#DCF87C',
    throughLine: 'Sweat the states nobody documents — the empty, the loading, the just-tapped.',
    related: ['motion', 'backend'],
    stance: 'home',
    footing:
      'This is the ground I stand on. Most of what I ship is the surface, and I have the most hours here by far.',
  },
  {
    id: 'ios',
    tag: 'Native iOS',
    title: 'At home on the device',
    lede: 'Apps that behave like they belong on the phone.',
    body: 'SwiftUI, learned properly rather than ported from web habits. Layout, gestures, and the small platform conventions that make an app feel native — the ones you only notice when they are missing. The Guided iOS app shares one backend with the web, so the two never drift apart on what a student sees.',
    practices: [
      'SwiftUI layout, navigation, and gestures',
      'A native app on a backend shared with the web',
      'Platform conventions honoured, not approximated',
      'Getting fluent in the details that make it feel at home',
    ],
    tools: ['SwiftUI', 'Swift', 'Supabase'],
    evidence: { label: 'Read about Guided', to: '/work/guided' },
    accent: '#8CC2FF',
    throughLine: 'The platform conventions you only notice when they are missing.',
    related: ['backend', 'frontend'],
    stance: 'learning',
    footing:
      'The newest of the five. I learned SwiftUI properly rather than porting web habits, and I am still getting fluent in the platform details that make an app feel at home.',
  },
  {
    id: 'backend',
    tag: 'Backend and data',
    title: 'The part you never see',
    lede: 'The quiet layer that keeps everything honest.',
    body: 'Supabase, auth, and the data model underneath a product. The work here is invisible when it goes well: web and native reading the same truth, permissions that hold, a schema that does not fight you six months later. Not glamorous, but the difference between a demo and something people can rely on.',
    practices: [
      'Data models that keep web and native in sync',
      'Authentication and row-level access',
      'Supabase as the shared source of truth',
      'Designing for the state you cannot see',
    ],
    tools: ['Supabase', 'PostgreSQL', 'TypeScript'],
    evidence: { label: 'The full toolkit', to: '/toolkit' },
    accent: '#7EE0C8',
    throughLine: 'Invisible when it goes well — the difference between a demo and something people rely on.',
    related: ['ios', 'ai'],
    stance: 'fluent',
    footing:
      'I can build the data layer a product actually needs — shared, authed, honest — without pretending it is my specialism.',
  },
  {
    id: 'ai',
    tag: 'Applied AI',
    title: 'Building with models, not around them',
    lede: 'AI woven into a real product, not bolted on.',
    body: 'The interesting question with Guided is restraint: when to withhold the answer so the understanding is earned. Applied AI, to me, is less about the model and more about the product decisions around it — what to ask, what to hold back, how to keep it curriculum-aware and honest rather than a generic chatbot with a subject sticker on it.',
    practices: [
      'A Socratic tutor that asks instead of answering',
      'Curriculum-aware behaviour for Abitur, IB, and GCSE',
      'Product judgement around what a model should and should not do',
      'Restraint as a feature, not a limitation',
    ],
    tools: ['LLMs', 'Prompt design', 'TypeScript'],
    evidence: { label: 'Read about Guided', to: '/work/guided' },
    accent: '#C4A5FF',
    throughLine: 'Restraint as a feature — knowing when to withhold the answer so the understanding is earned.',
    related: ['backend', 'frontend'],
    stance: 'fluent',
    footing:
      'My confidence here is on the product side: what to ask and what to withhold. The model is not the hard part — the restraint is.',
  },
  {
    id: 'motion',
    tag: 'Motion and design',
    title: 'Craft in the small moments',
    lede: 'The things people feel but cannot name.',
    body: `Typography, timing, and the spacing between things. This site is my open workbench for it — ${COMPONENT_COUNT} hand-built motion components, each one made from scratch and each one reduced-motion aware. If a technique lands here, I understand it well enough to reach for it in real work without a library doing the thinking.`,
    practices: [
      `${COMPONENT_COUNT}+ hand-built animation components`,
      'A Fraunces-and-Inter type system, self-hosted',
      'Easing, spring, and stagger chosen by feel',
      'Every motion path with a reduced-motion fallback',
    ],
    tools: ['Framer Motion', 'CSS', 'Canvas', 'SVG'],
    evidence: { label: 'The component library', to: '/library' },
    accent: '#FF9FB2',
    throughLine: 'The things people feel but cannot name — typography, timing, the spacing between things.',
    related: ['frontend'],
    stance: 'home',
    footing:
      'My deepest craft and my open workbench. If a technique lands on this site, I can reach for it in real work without a library doing the thinking.',
  },
] as const

/** Count for the little "N disciplines, one craft" line. */
export const DISCIPLINE_COUNT = DISCIPLINES.length

// The honest overlaps — how two disciplines actually meet in the real work.
// Each line is grounded in a fact the site already states elsewhere (the
// shared Supabase backend, motion built into the frontend, the curriculum-aware
// tutor), never an invented synergy. Keyed by a canonical sorted id pair so a
// lookup is order-independent. The `related` arrays above define which pairs are
// real; every one of those has an entry here, and nothing claims a connection
// the topology does not already assert.
const OVERLAP_ENTRIES: readonly { pair: readonly [string, string]; note: string }[] = [
  {
    pair: ['frontend', 'motion'],
    note: 'Motion lives inside the frontend, not beside it — the same components that render the interface are the ones that animate it.',
  },
  {
    pair: ['backend', 'frontend'],
    note: 'The surface a person touches is only honest if it reflects the data underneath — the frontend reads the same source the backend guards.',
  },
  {
    pair: ['backend', 'ios'],
    note: 'The Guided iOS app and the web read one shared Supabase backend, so the two never drift on what a student sees.',
  },
  {
    pair: ['frontend', 'ios'],
    note: 'Web and native solve the same product in two idioms — one way of thinking about interface, honoured to each platform.',
  },
  {
    pair: ['ai', 'backend'],
    note: 'Applied AI leans on the data model — the curriculum context the tutor reasons over lives in the backend, not the prompt.',
  },
  {
    pair: ['ai', 'frontend'],
    note: 'A model only reaches a student through the interface — what to ask and what to withhold is a frontend decision as much as a model one.',
  },
]

/** Canonical key for an unordered discipline pair. */
function overlapKey(a: string, b: string): string {
  return [a, b].sort().join('+')
}

const OVERLAPS: ReadonlyMap<string, string> = new Map(
  OVERLAP_ENTRIES.map((e) => [overlapKey(e.pair[0], e.pair[1]), e.note]),
)

/** The honest one-line account of how two disciplines meet, order-independent.
 * Returns undefined for a pair that is not a real, asserted relationship. */
export function getOverlap(a: string, b: string): string | undefined {
  return OVERLAPS.get(overlapKey(a, b))
}

export type Stance = Discipline['stance']

/** The honest footing ladder, ordered from most-settled to newest. Each rung is
 * a self-assessment band, not a score: `label` names the band, `blurb` says what
 * sitting in it honestly means. The rungs are derived-at-read against DISCIPLINES
 * so the groups can never drift from the per-discipline `stance` values. */
export const STANCE_META: readonly { id: Stance; label: string; blurb: string }[] = [
  { id: 'home', label: 'Home ground', blurb: 'Where I have the most hours, and the most taste.' },
  { id: 'fluent', label: 'Fluent', blurb: 'I can carry real work here without pretending it is my specialism.' },
  { id: 'learning', label: 'Still learning', blurb: 'Newer to me, and honest about it.' },
]

/** Group the disciplines by stance, in STANCE_META order, dropping any empty
 * rung. Derived live from DISCIPLINES so adding or re-rating a discipline needs
 * no edit here. */
export function getFootingLadder(): readonly {
  id: Stance
  label: string
  blurb: string
  disciplines: readonly Discipline[]
}[] {
  return STANCE_META.map((s) => ({
    ...s,
    disciplines: DISCIPLINES.filter((d) => d.stance === s.id),
  })).filter((rung) => rung.disciplines.length > 0)
}

/** Count of disciplines at each stance, for honest at-a-glance copy. */
export const STANCE_COUNTS: Readonly<Record<Stance, number>> = DISCIPLINES.reduce(
  (acc, d) => ({ ...acc, [d.stance]: (acc[d.stance] ?? 0) + 1 }),
  {} as Record<Stance, number>,
)

/** Look up a discipline and its position by id, for the /range/:id detail
 * pages and their prev/next pager. Returns undefined for an unknown id. */
export function getDiscipline(
  id: string | undefined,
): { discipline: Discipline; index: number } | undefined {
  if (!id) return undefined
  const index = DISCIPLINES.findIndex((d) => d.id === id)
  return index === -1 ? undefined : { discipline: DISCIPLINES[index], index }
}
