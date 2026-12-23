// The questions people actually ask Arseniy — answered plainly, in his own
// voice. Honest only: co-founder of Guided, based in Berlin, still a student,
// builds across the whole stack. No invented clients, metrics, or availability
// promises. The answers carry ReactNode links, so the copy lives in the page
// (Answers.tsx) rather than here; this file is the question set, its shape, and
// the honest grouping the page filters by.

// The honest buckets the questions fall into — plain categories, not claims.
// The page renders one filter chip per topic (plus "All"), and the order here
// is the order they appear in: who I am, then how the work is made, then the
// one project that keeps coming up, then how to actually start something.
export const ANSWER_TOPICS = [
  'Who I am',
  'The craft',
  'The work',
  'Working together',
] as const

export type AnswerTopic = (typeof ANSWER_TOPICS)[number]

export interface Answer {
  /** Stable id — the deep-link target (`/answers#id`) and the running count. */
  id: string
  /** The question, as someone would actually ask it. */
  q: string
  /** Which honest bucket it belongs to, for the topic filter. */
  topic: AnswerTopic
}

// Ordered from "who are you" outward to "how do we work together". The page
// renders each answer body itself (keyed by `id`) so it can link into /work,
// /now, /colophon, and the contact dialog without pulling JSX into a data
// module — and so this file stays the single source for the question set.
export const ANSWERS: Answer[] = [
  { id: 'who', q: 'Who are you, in one line?', topic: 'Who I am' },
  { id: 'what', q: 'What do you actually do?', topic: 'Who I am' },
  { id: 'guided', q: 'Guided keeps coming up — what is it?', topic: 'The work' },
  { id: 'site', q: 'Is this a portfolio or a playground?', topic: 'The work' },
  { id: 'student', q: 'You are a student and a founder at once?', topic: 'Who I am' },
  { id: 'motion', q: 'Why so much motion on a portfolio?', topic: 'The craft' },
  { id: 'template', q: 'Did you use a template or a UI kit?', topic: 'The craft' },
  { id: 'code', q: 'Can I actually read the code behind this?', topic: 'The craft' },
  { id: 'stack', q: 'Frontend, backend, native — really all of it?', topic: 'The craft' },
  { id: 'berlin', q: 'Where are you based, and does it matter?', topic: 'Who I am' },
  { id: 'focus', q: 'What are you focused on right now?', topic: 'Who I am' },
  { id: 'care', q: 'What do you care about in the work?', topic: 'The craft' },
  { id: 'reach', q: 'How do we work together?', topic: 'Working together' },
]

export const ANSWER_COUNT = ANSWERS.length
