import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SplitText } from '../components/SplitText'
import { TrueFocus } from '../components/TrueFocus'
import { SpotlightCard } from '../components/SpotlightCard'
import { MagneticButton } from '../components/MagneticButton'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { DisciplineWeb } from '../components/DisciplineWeb'
import { DisciplineDemo } from '../components/DisciplineDemo'
import { FootingLadder } from '../components/FootingLadder'
import { ProjectLinks } from '../components/ProjectLinks'
import { Aurora } from '../components/Aurora'
import { useContact } from '../components/ContactDialog'
import { Seo } from '../components/Seo'
import { DISCIPLINES, DISCIPLINE_COUNT, STANCE_COUNTS, getOverlap } from '../data/disciplines'
import { getProjectsForDiscipline } from '../data/projects'

const EASE = [0.16, 1, 0.3, 1] as const

// WHERE THEY MEET — the overlaps of the active discipline, in prose. The web
// above shows the topology (which nodes are wired); this says, honestly, what
// each of those edges *is* in the real work. Keyed to the shared `active`
// selection so it re-plays as the explorer and the web change, and tinted in
// both disciplines' accents so a meeting reads as a meeting of two colours.
// Reduced motion collapses the stagger to a plain swap.
function OverlapPanel({ active }: { active: number }) {
  const reduce = useReducedMotion()
  const d = DISCIPLINES[active]
  const meetings = d.related
    .map((rid) => {
      const r = DISCIPLINES.find((x) => x.id === rid)
      const note = r ? getOverlap(d.id, r.id) : undefined
      return r && note ? { r, note } : null
    })
    .filter((m): m is { r: (typeof DISCIPLINES)[number]; note: string } => Boolean(m))

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={d.id}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="grid gap-4 sm:grid-cols-2"
      >
        {meetings.map((m, i) => (
          <motion.div
            key={m.r.id}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE, delay: 0.06 + i * 0.07 }}
            className="rounded-2xl border border-white/10 bg-white/[0.02] p-6"
          >
            {/* The two disciplines as tinted nodes joined by a gradient line —
                the meeting drawn, not just described. */}
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: d.accent }}
                />
                <span className="text-xs font-semibold text-white/60">{d.tag}</span>
              </span>
              <span
                aria-hidden
                className="h-px flex-1"
                style={{ background: `linear-gradient(to right, ${d.accent}, ${m.r.accent})` }}
              />
              <Link
                to={`/range/${m.r.id}`}
                className="flex items-center gap-2 transition-opacity hover:opacity-80"
              >
                <span className="text-xs font-semibold text-white/80">{m.r.tag}</span>
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: m.r.accent }}
                />
              </Link>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/60">{m.note}</p>
          </motion.div>
        ))}
      </motion.div>
    </AnimatePresence>
  )
}

// The detail panel for whichever discipline is selected. Cross-fades and lifts
// as the selection changes; under reduced motion it swaps instantly.
function DisciplineDetail({ index }: { index: number }) {
  const reduce = useReducedMotion()
  const d = DISCIPLINES[index]
  // The real projects that genuinely exercise this discipline — the honest
  // proof of the "more than one project" claim, surfaced inline in the explorer
  // rather than only on the /range/:id detail pages. Tinted in the discipline's
  // own accent so the evidence reads in that discipline's colour.
  const seenIn = getProjectsForDiscipline(d.id)
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={d.id}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="flex h-full flex-col p-8 sm:p-10"
      >
        <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#DCF87C]">{d.tag}</p>
        <h3 className="mt-4 font-display text-3xl font-bold leading-[1.1] tracking-tight text-white sm:text-4xl">
          {d.title}
        </h3>
        <p className="mt-3 text-lg text-white/70">{d.lede}</p>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-white/55">{d.body}</p>

        {/* SEE IT LIVE — the honest "show, don't tell". The same per-discipline
            demonstration that used to live only on the deep /range/:id pages,
            pulled up into the explorer so the range is proved in place rather
            than described. Keyed to the active discipline, so it re-mounts and
            re-plays as the selection changes; reduced motion is handled inside. */}
        <div className="mt-8">
          <DisciplineDemo id={d.id} accent={d.accent} />
        </div>

        <div className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/40">In practice</p>
          <ul className="mt-4 space-y-2.5">
            {d.practices.map((p, i) => (
              <motion.li
                key={p}
                initial={reduce ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, ease: EASE, delay: 0.08 + i * 0.06 }}
                className="flex items-start gap-3 text-sm leading-relaxed text-white/70"
              >
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#DCF87C]" />
                {p}
              </motion.li>
            ))}
          </ul>
        </div>

        <div className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/40">Reached for</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {d.tools.map((t) => (
              <span
                key={t}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        {seenIn.length > 0 && (
          <div className="mt-8">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/40">
              Seen in
            </p>
            <ProjectLinks
              projects={seenIn.map((p) => ({ slug: p.slug, title: p.title, meta: p.year }))}
              accent={d.accent}
              stagger={false}
              className="mt-3"
            />
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-8">
          <Link
            to={`/range/${d.id}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-white transition-opacity hover:opacity-80"
          >
            Open this discipline
            <span aria-hidden>-&gt;</span>
          </Link>
          <Link
            to={d.evidence.to}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
          >
            {d.evidence.label}
            <span aria-hidden>-&gt;</span>
          </Link>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

export default function Range() {
  const { open: openContact } = useContact()
  const [active, setActive] = useState(0)

  // Arrow-key navigation across the discipline list, so the explorer is fully
  // keyboard-drivable, not just clickable.
  function onListKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault()
      setActive((i) => (i + 1) % DISCIPLINES.length)
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault()
      setActive((i) => (i - 1 + DISCIPLINES.length) % DISCIPLINES.length)
    }
  }

  return (
    <>
      <Seo
        title="The range"
        description="The disciplines Arseniy Cherednichenko works across — frontend, native iOS, backend, applied AI, and motion. One product, but the craft spans the whole stack."
      />

      {/* HERO */}
      <header className="relative isolate overflow-hidden pb-16 pt-36 sm:pt-44">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_50%_30%,black,transparent_72%)]"
        >
          <Aurora />
        </div>
        <div className="mx-auto w-full max-w-4xl px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <Eyebrow>Range</Eyebrow>
          </motion.div>
          <h1 className="mt-6 font-display text-5xl font-bold leading-[1.04] tracking-tight sm:text-7xl">
            <SplitText as="span" text="More than" trigger="mount" delay={0.1} className="block" />
            <SplitText as="span" text="one project." gradient trigger="mount" delay={0.3} className="block" />
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: EASE }}
            className="mt-7 max-w-xl text-lg leading-relaxed text-white/60"
          >
            Guided is what I am building, but it is not the whole of what I do. I work across the stack
            and across disciplines — and the constant underneath all of them is the craft, not the
            product.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4, ease: EASE }}
            className="mt-9"
          >
            <TrueFocus
              words={DISCIPLINES.map((d) => d.tag)}
              className="font-display text-xl font-semibold tracking-tight text-white sm:text-2xl"
            />
          </motion.div>
        </div>
      </header>

      {/* EXPLORER */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-24">
        {/* The explorer opens straight into a tablist + active-discipline panel
            whose title is an <h3>; with no visible section title, a level-2
            heading would be missing and the outline would skip h1 -> h3 out of
            the hero. A screen-reader-only h2 names the section without changing
            the layout. */}
        <h2 className="sr-only">Explore the disciplines</h2>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_1fr]">
          {/* Discipline selector — a keyboard-navigable list with a springing
              lime marker on the active row. */}
          <div
            role="tablist"
            aria-label="Disciplines"
            aria-orientation="vertical"
            tabIndex={0}
            onKeyDown={onListKey}
            className="flex flex-col gap-1.5 rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/40 lg:sticky lg:top-28 lg:self-start"
          >
            {DISCIPLINES.map((d, i) => {
              const isActive = i === active
              return (
                <button
                  key={d.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActive(i)}
                  className="relative flex items-center gap-4 rounded-2xl px-4 py-4 text-left transition-colors"
                >
                  {isActive && (
                    <motion.span
                      layoutId="range-active"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-2xl border border-[#DCF87C]/25 bg-white/[0.05]"
                    />
                  )}
                  <span
                    aria-hidden
                    className={`font-display text-sm font-bold tabular-nums transition-colors ${
                      isActive ? 'text-[#DCF87C]' : 'text-white/30'
                    }`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block text-base font-semibold transition-colors ${
                        isActive ? 'text-white' : 'text-white/60'
                      }`}
                    >
                      {d.tag}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-white/40">{d.lede}</span>
                  </span>
                </button>
              )
            })}
          </div>

          {/* Detail panel. */}
          <SpotlightCard className="min-h-[34rem]">
            <DisciplineDetail index={active} />
          </SpotlightCard>
        </div>
      </section>

      {/* THE WEB — the same disciplines, drawn as the connected thing they are.
          Shares the explorer's active selection: pick a node here and the panel
          above follows, and vice versa. */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_minmax(0,26rem)]">
          <div>
            <Reveal>
              <Eyebrow>Not five things</Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="mt-5 font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
                One connected way of working
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-white/55">
                These are not five separate skills sitting in five separate folders. The backend feeds
                the native app, motion lives inside the frontend, and applied AI leans on both the data
                and the surface. Touch a node to see what it is wired to — the lit links are the honest
                ones the rest of the site already claims.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <p className="mt-6 text-sm font-medium text-white/45">
                Showing:{' '}
                <span className="font-semibold text-white/80">{DISCIPLINES[active].tag}</span>
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <DisciplineWeb disciplines={DISCIPLINES} active={active} onSelect={setActive} />
          </Reveal>
        </div>
      </section>

      {/* WHERE THEY MEET — the overlaps of the active discipline, in honest
          prose. The web says which disciplines are wired; this says what each
          wire is in the real work. Shares the explorer's selection. */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-24">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <div>
            <Reveal>
              <Eyebrow>Where they meet</Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="mt-5 font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
                The edges, in plain words
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <p className="max-w-sm text-sm leading-relaxed text-white/50">
              How{' '}
              <span className="font-semibold text-white/80">{DISCIPLINES[active].tag}</span> actually
              meets the disciplines next to it — no invented synergy, only the joins the work already
              has.
            </p>
          </Reveal>
        </div>
        <OverlapPanel active={active} />
      </section>

      {/* WHERE I STAND — the honest counterweight. The sections above argue the
          range is real; this one refuses to flatten it into one confident line.
          The ladder groups the disciplines by how settled I actually am, and
          shares the explorer's selection, so picking a rung drives the whole
          page. The line below restates the active discipline's honest footing. */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-24">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <div>
            <Reveal>
              <Eyebrow>Where I stand</Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="mt-5 font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
                Five disciplines, not level
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <p className="max-w-sm text-sm leading-relaxed text-white/50">
              A CV flattens all five into one confident line. The honest version:{' '}
              <span className="font-semibold text-white/80">{STANCE_COUNTS.home}</span> I am most
              settled in, <span className="font-semibold text-white/80">{STANCE_COUNTS.fluent}</span>{' '}
              I can carry real work in, and{' '}
              <span className="font-semibold text-white/80">{STANCE_COUNTS.learning}</span> I am still
              learning.
            </p>
          </Reveal>
        </div>
        <FootingLadder active={active} onSelect={setActive} />
        <AnimatePresence mode="wait">
          <motion.p
            key={DISCIPLINES[active].id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="mt-7 max-w-2xl border-l-2 pl-5 text-base leading-relaxed text-white/60"
            style={{ borderColor: DISCIPLINES[active].accent }}
          >
            <span className="font-semibold text-white/80">{DISCIPLINES[active].tag}:</span>{' '}
            {DISCIPLINES[active].footing}
          </motion.p>
        </AnimatePresence>
      </section>

      {/* THE CONSTANT — a small statement band that ties it together. */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-24">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-10 text-center sm:p-14">
            <p className="font-display text-2xl font-semibold leading-snug tracking-tight text-white/85 sm:text-3xl">
              <AnimatedCounter value={DISCIPLINE_COUNT} className="text-[#DCF87C]" /> disciplines,{' '}
              <GradientText>one craft.</GradientText>
            </p>
            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-white/55">
              I would rather be a builder who can carry an idea from a data model to the last frame of an
              animation than a specialist who has to hand it off four times. The range is the point.
            </p>
          </div>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-32">
        <Reveal>
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
              Have something that spans a few of these?
            </h2>
            <div className="flex flex-wrap gap-3">
              <MagneticButton
                onClick={openContact}
                className="rounded-full bg-[#DCF87C] px-7 py-3.5 font-semibold text-black"
              >
                Get in touch
              </MagneticButton>
              <Link
                to="/work"
                className="rounded-full border border-white/15 px-7 py-3.5 font-semibold text-white transition-colors hover:bg-white/[0.06]"
              >
                See the work
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
