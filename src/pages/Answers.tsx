import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { Permalink } from '../components/Permalink'
import { Threads } from '../components/Threads'
import { Seo } from '../components/Seo'
import { useContact } from '../components/ContactDialog'
import {
  ANSWERS,
  ANSWER_COUNT,
  ANSWER_TOPICS,
  type Answer,
} from '../data/answers'

const EASE = [0.16, 1, 0.3, 1] as const

// A small link that matches the site's lime, used inside answer bodies.
function A({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="text-[#DCF87C] underline-offset-4 hover:underline">
      {children}
    </Link>
  )
}

// The answer bodies, keyed by the stable id from `answers.ts` so the data
// module stays the single source for the question set and this page only has to
// carry the prose — which lives here as JSX so it can link into the rest of the
// site. Every line is honest: co-founder of Guided, Berlin, student, full-stack
// builder — no invented clients, numbers, or promises.
const BODIES: Record<string, ReactNode> = {
  who: (
    <>
      Arseniy Cherednichenko — I co-founded <A to="/work/guided">Guided</A>,
      build across the whole stack, and I am still a student. Berlin-based,
      happiest with an interface half-finished and a hard problem underneath it.
    </>
  ),
  what: (
    <>
      Design and build software end to end: the React and TypeScript web
      interface, a native iOS app in SwiftUI, and the Supabase backend and data
      model underneath. The <A to="/toolkit">toolkit</A> is the short version;
      the point is that I hold every layer, so the seams stay invisible.
    </>
  ),
  guided: (
    <>
      A Socratic AI tutor that asks the questions that build understanding
      instead of handing over answers, curriculum-aware for the Abitur, IB, and
      GCSE. I co-founded it and build across the whole thing — but it is one
      project, not the whole story. The rest of the <A to="/work">work</A> and
      the <A to="/playground">playground</A> are just as much me.
    </>
  ),
  site: (
    <>
      Both, and the split is the point. The <A to="/work">work</A> is the
      finished case — the projects stated plainly. The{' '}
      <A to="/playground">playground</A> is where the pieces get built and
      stress-tested first: nearly every animation and interaction here started
      as an experiment over there. One is the result; the other is the workshop
      you can walk through.
    </>
  ),
  student: (
    <>
      Yes, and I would not trade either. School keeps me learning things I would
      never reach for on my own; building Guided is where I find out which of
      them actually hold up. The overlap is tight, but shipping a real product
      next to coursework has taught me more about focus than either could alone.
    </>
  ),
  motion: (
    <>
      Because motion is part of the craft I am showing, not decoration on top of
      it. Every animation here is a hand-built component, tuned for timing and
      weight, and every one respects{' '}
      <span className="text-white/80">prefers-reduced-motion</span> — turn that
      on and the site goes calm and still. Motion that does not earn its place
      gets cut.
    </>
  ),
  template: (
    <>
      No. No template, no component library, no UI kit — every piece is built by
      hand in React, TypeScript, and Tailwind. The{' '}
      <A to="/colophon">colophon</A> lays out exactly how it is made and links
      straight to the source, so you can check.
    </>
  ),
  code: (
    <>
      Yes, genuinely. The <A to="/anatomy">anatomy</A> page pulls real component
      files straight from the repository — the source you read there is the
      exact code that runs, never a retyped copy — and the{' '}
      <A to="/colophon">colophon</A> links the rest. Nothing here is a black
      box.
    </>
  ),
  stack: (
    <>
      Really. Frontend is where most of my interface work lives, but I am just
      as at home in a SwiftUI view, an auth flow, or a Supabase schema. Owning
      the full stack is not a boast — it is how a small team keeps a product
      coherent when web and native have to agree on everything.
    </>
  ),
  berlin: (
    <>
      Berlin. It matters in the ordinary ways — the timezone I answer email in,
      the pace I like to work at — more than the romantic ones. What I am
      focused on this week is always on the <A to="/now">now</A> page, kept
      current by hand.
    </>
  ),
  focus: (
    <>
      Whatever is on the <A to="/now">now</A> page — I keep it current by hand,
      so it is the honest answer at any given week rather than a frozen one. And
      the site itself is a running log: the <A to="/changelog">changelog</A>{' '}
      records what actually shipped, a little most days, out in the open.
    </>
  ),
  care: (
    <>
      That it feels right, and that it is honest. The slow part — the timing of a
      transition, the weight of a heading, the spacing between things — is where
      the craft actually lives, and I would rather ship one thing that feels
      finished than five that do not. Nothing on this site is faked or padded to
      look bigger than it is.
    </>
  ),
  reach: (
    <>
      The fastest way is to just say hello — I read everything. If a problem is
      interesting and the people are good, I want to hear about it. Reach me on
      the <A to="/contact">contact</A> page, or press{' '}
      <span className="text-white/80">g</span> then{' '}
      <span className="text-white/80">c</span> from anywhere on the site.
    </>
  ),
}

// Honest extra search terms per question, so the live filter finds a question
// by a word that lives in its answer (e.g. "supabase", "abitur") and not only
// by the words in the question itself. Every term is a fact already stated in
// the answer above — nothing here is a claim the page does not also make.
const KEYWORDS: Record<string, string> = {
  who: 'arseniy cherednichenko berlin founder co-founder student',
  what: 'design build react typescript swiftui ios supabase backend frontend toolkit layers end to end',
  guided: 'socratic ai tutor abitur ib gcse curriculum understanding',
  site: 'portfolio playground work experiment workshop finished built craft process',
  student: 'school founder learning coursework focus shipping',
  motion: 'animation framer reduced motion timing weight decoration craft',
  template: 'template ui kit component library react tailwind colophon source hand built',
  code: 'code source open repository anatomy colophon read black box transparent github',
  stack: 'frontend backend native swiftui auth supabase schema full stack',
  berlin: 'berlin timezone email pace now location germany',
  focus: 'now focus current working changelog shipped weekly log open latest',
  care: 'honest craft timing transition heading spacing finished faked padded',
  reach: 'contact email hello collaborate work together shortcut',
}

// Highlight the matched run of the query inside a question, so the eye lands on
// why a result matched. First occurrence only — enough to orient, not noisy.
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  if (i === -1) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-[#DCF87C]/20 px-0.5 text-[#DCF87C]">
        {text.slice(i, i + q.length)}
      </mark>
      {text.slice(i + q.length)}
    </>
  )
}

// One disclosure row. The question is a real toggle button (aria-expanded +
// aria-controls), the copy-link sits beside it (never nested inside the button,
// which would be invalid), and the panel animates its height open and closed —
// collapsing to an instant swap under reduced motion. The row carries the
// answer's `id`, so `/answers#motion` deep-links straight to it.
function QARow({
  answer,
  isOpen,
  onToggle,
  query,
}: {
  answer: Answer
  isOpen: boolean
  onToggle: () => void
  query: string
}) {
  const reduce = useReducedMotion()
  return (
    <div id={answer.id} className="group scroll-mt-28 border-b border-white/10">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={`${answer.id}-panel`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-5 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DCF87C]/60"
        >
          <span
            aria-hidden
            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border text-white/50 transition-colors ${
              isOpen
                ? 'border-[#DCF87C]/50 text-[#DCF87C]'
                : 'border-white/15 group-hover:border-white/30'
            }`}
          >
            <motion.svg
              viewBox="0 0 24 24"
              width="12"
              height="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ rotate: isOpen ? 180 : 0 }}
              transition={{ duration: reduce ? 0 : 0.3, ease: EASE }}
            >
              <path d="M6 9l6 6 6-6" />
            </motion.svg>
          </span>
          <span className="min-w-0 flex-1 font-display text-lg font-medium tracking-tight text-white/90 transition-colors group-hover:text-white sm:text-xl">
            <Highlight text={answer.q} query={query} />
          </span>
          <span className="hidden shrink-0 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/25 sm:inline">
            {answer.topic}
          </span>
        </button>
        <Permalink id={answer.id} label={answer.q} />
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="panel"
            id={`${answer.id}-panel`}
            role="region"
            aria-label={answer.q}
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0.15 : 0.4, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="max-w-2xl pb-6 pl-9 pr-2 text-[15px] leading-relaxed text-white/60">
              {BODIES[answer.id]}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// The /answers page: the questions people actually ask, answered plainly in
// Arseniy's own voice. Now a live index — search the questions, filter by an
// honest topic, and deep-link straight to any answer — rather than a static
// list. It de-centers Guided by design: most answers pull the reader outward
// into the rest of the site rather than back to one project.
export default function Answers() {
  const reduce = useReducedMotion()
  const { open } = useContact()
  const { hash } = useLocation()

  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState<string>('All')
  // Independent disclosures (a set of open ids), so search results can all be
  // read at once. The first question is open to start, as it was before.
  const [openIds, setOpenIds] = useState<Set<string>>(
    () => new Set([ANSWERS[0].id]),
  )

  // A deep-link (/answers#care) opens that answer and clears any active filter
  // so the row is in the DOM for the app's scroll-to-hash manager to find.
  useEffect(() => {
    const id = hash.replace(/^#/, '')
    if (id && ANSWERS.some((a) => a.id === id)) {
      setTopic('All')
      setQuery('')
      setOpenIds((prev) => {
        const next = new Set(prev)
        next.add(id)
        return next
      })
    }
  }, [hash])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ANSWERS.filter((a) => topic === 'All' || a.topic === topic).filter(
      (a) =>
        !q ||
        a.q.toLowerCase().includes(q) ||
        (KEYWORDS[a.id] ?? '').includes(q),
    )
  }, [query, topic])

  const filtering = query.trim() !== '' || topic !== 'All'
  const anyOpen = visible.some((a) => openIds.has(a.id))

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  // Expand / collapse all applies to the currently visible set, so it reads as
  // "open everything I can see" rather than silently touching hidden rows.
  const setAllVisible = (wantOpen: boolean) =>
    setOpenIds((prev) => {
      const next = new Set(prev)
      for (const a of visible) {
        if (wantOpen) next.add(a.id)
        else next.delete(a.id)
      }
      return next
    })

  const chips = ['All', ...ANSWER_TOPICS]

  return (
    <>
      <Seo
        title="Answers"
        description="The questions people actually ask Arseniy Cherednichenko — who he is, what he builds, and how to work together — answered plainly and honestly. Search, filter by topic, and deep-link to any answer."
      />

      {/* HEADER */}
      <header className="relative isolate mx-auto w-full max-w-4xl overflow-hidden px-6 pb-10 pt-36 sm:pt-44">
        {/* Ambient thread field, radial-masked to the top-right so it never
            fights the left-aligned copy. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(120%_80%_at_80%_12%,#000_0%,transparent_66%)]"
        >
          <Threads count={11} amplitude={10} />
        </div>
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <Eyebrow>Answers</Eyebrow>
        </motion.div>
        <motion.h1
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.05, ease: EASE }}
          className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl"
        >
          The questions <GradientText>people ask</GradientText>.
        </motion.h1>
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
          className="mt-8 max-w-xl text-lg leading-relaxed text-white/60"
        >
          No form to fill in, no back-and-forth. Here are the {ANSWER_COUNT}{' '}
          questions I get asked most, answered the way I would answer them in
          person — plainly, and without dressing anything up. Search them, or
          jump to a topic.
        </motion.p>
      </header>

      {/* CONTROLS — search + topic filter */}
      <section className="mx-auto w-full max-w-4xl px-6">
        <Reveal>
          <div className="relative">
            <SearchGlyph />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the questions…"
              aria-label="Search the questions"
              className="w-full rounded-full border border-white/12 bg-white/[0.03] py-3 pl-11 pr-11 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#DCF87C]/50 focus:ring-2 focus:ring-[#DCF87C]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-white/40 transition-colors hover:bg-white/10 hover:text-white"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {chips.map((c) => {
              const active = topic === c
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTopic(c)}
                  aria-pressed={active}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#DCF87C]/60 bg-[#DCF87C]/10 text-[#DCF87C]'
                      : 'border-white/12 text-white/55 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {c}
                </button>
              )
            })}
          </div>

          {/* Result meta — honest count + a collapse/expand control. */}
          <div className="mt-5 flex items-center justify-between text-sm text-white/40">
            <span aria-live="polite">
              {filtering ? (
                <>
                  <span className="tabular-nums text-white/70">
                    {visible.length}
                  </span>{' '}
                  of {ANSWER_COUNT} {visible.length === 1 ? 'question' : 'questions'}
                </>
              ) : (
                <>
                  <span className="tabular-nums text-white/70">
                    {ANSWER_COUNT}
                  </span>{' '}
                  questions
                </>
              )}
            </span>
            {visible.length > 0 && (
              <button
                type="button"
                onClick={() => setAllVisible(!anyOpen)}
                className="text-xs font-medium text-white/45 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                {anyOpen ? 'Collapse all' : 'Expand all'}
              </button>
            )}
          </div>
        </Reveal>
      </section>

      {/* Q&A */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-8 pt-6">
        {visible.length > 0 ? (
          <div className="border-t border-white/10">
            {visible.map((a) => (
              <QARow
                key={a.id}
                answer={a}
                isOpen={openIds.has(a.id)}
                onToggle={() => toggle(a.id)}
                query={query}
              />
            ))}
          </div>
        ) : (
          <EmptyState query={query} onReset={() => { setQuery(''); setTopic('All') }} onAsk={open} />
        )}
      </section>

      {/* STILL WONDERING */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-8">
        <Reveal>
          <p className="max-w-xl text-sm leading-relaxed text-white/40">
            Something not here? That is the most interesting kind of question.
            Ask it directly — I would rather answer the real thing than guess at
            it.
          </p>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-4xl px-6 py-24 text-center">
        <Reveal>
          <h2 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
            Still
            <br />
            wondering?
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={open}
              className="rounded-full bg-[#DCF87C] px-8 py-4 text-lg font-semibold text-black transition hover:brightness-105"
            >
              Ask me directly
            </button>
            <Link
              to="/work"
              className="rounded-full border border-white/15 px-8 py-4 text-lg font-semibold text-white transition-colors hover:bg-white/[0.06]"
            >
              See the work
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  )
}

// The designed empty state — not a dead end. Names what was searched, and turns
// the miss into the invitation the whole page is really about.
function EmptyState({
  query,
  onReset,
  onAsk,
}: {
  query: string
  onReset: () => void
  onAsk: () => void
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.02] px-6 py-16 text-center">
      <p className="mx-auto max-w-sm text-lg text-white/70">
        No question matches{' '}
        {query.trim() ? (
          <span className="text-white">“{query.trim()}”</span>
        ) : (
          'that topic'
        )}{' '}
        yet.
      </p>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-white/45">
        That is the most interesting kind of question — the one I have not
        written down. Ask it directly and I will answer the real thing.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onAsk}
          className="rounded-full bg-[#DCF87C] px-6 py-3 text-sm font-semibold text-black transition hover:brightness-105"
        >
          Ask me directly
        </button>
        <button
          type="button"
          onClick={onReset}
          className="rounded-full border border-white/15 px-6 py-3 text-sm font-medium text-white/80 transition-colors hover:bg-white/[0.06]"
        >
          Clear the search
        </button>
      </div>
    </div>
  )
}

// The search mark — a plain magnifier, matching the site's restrained line
// iconography (currentColor, round caps), no emoji.
function SearchGlyph() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/30"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  )
}
