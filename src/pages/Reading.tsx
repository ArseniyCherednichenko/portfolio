import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { SplitText } from '../components/SplitText'
import { SpotlightCard } from '../components/SpotlightCard'
import { ShinyText } from '../components/ShinyText'
import { DotGrid } from '../components/DotGrid'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { Seo } from '../components/Seo'
import { useBerlinTime } from '../hooks/useBerlinTime'
import {
  CURRENTS,
  SHELF,
  CURRENTS_COUNT,
  SHELF_OPEN_COUNT,
  SHELF_FILLED_COUNT,
  LAST_UPDATED,
  LOCATION,
} from '../data/reading'

const EASE = [0.16, 1, 0.3, 1] as const

// Format the ISO LAST_UPDATED as "14 December 2026", parsed as UTC so the day
// never shifts with the viewer's timezone. Mirrors the /now and /uses helpers.
function formatUpdated(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  const date = new Date(Date.UTC(y, m - 1, d))
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

// One shelf slot — a real, named book, or an honest open slot. An open slot
// carries the same "To fill in" treatment the /uses and /now pages use, so the
// shelf never pretends to hold reading it does not. The lime dot lights on hover
// only for a slot that actually holds a book, the way the Uses kit cards do.
function ShelfCard({
  area,
  title,
  author,
  note,
  placeholder,
}: {
  area: string
  title?: string
  author?: string
  note: string
  placeholder?: boolean
}) {
  return (
    <SpotlightCard className="group h-full">
      <div className="flex h-full flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/35">
            {area}
          </span>
          {placeholder && (
            <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/35">
              To fill in
            </span>
          )}
        </div>
        {placeholder ? (
          // An open slot: the spine is drawn empty, honestly, rather than filled
          // with an invented title. A low dashed rule stands in for the book.
          <div className="mt-4 flex items-center gap-2.5" aria-hidden>
            <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-white/15" />
            <span className="h-px flex-1 border-t border-dashed border-white/15" />
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2.5">
            <span className="mt-0.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-white/25 transition-colors group-hover:bg-[#DCF87C]" />
            <h3 className="font-display text-lg font-semibold leading-tight tracking-tight text-white transition-transform group-hover:translate-x-0.5">
              {title}
              {author && <span className="font-normal text-white/45"> · {author}</span>}
            </h3>
          </div>
        )}
        <p
          className={`mt-3 text-[14.5px] leading-relaxed ${
            placeholder ? 'text-white/40' : 'text-white/60'
          }`}
        >
          {note}
        </p>
      </div>
    </SpotlightCard>
  )
}

// The /reading page ("The shelf") — the reading-page convention in the site's
// own voice, and the honest companion to /uses and /now. It de-centers any
// single project on purpose: its first half is the handful of real questions
// the reading circles (each linked back to where that thinking already lives on
// the site), and its second half is the specific shelf, deliberately still
// filling in the open. Honest throughout: the currents are real, the titles are
// clearly-marked open slots rather than invented reading.
export default function Reading() {
  const reduce = useReducedMotion()
  const { time, awake } = useBerlinTime()
  const updated = formatUpdated(LAST_UPDATED)

  return (
    <>
      <Seo
        title="Reading"
        description="The shelf — the questions Arseniy's reading circles, and the specific titles still filling in the open. The honest companion to the now and uses pages, from Berlin."
      />

      {/* HEADER */}
      <header className="relative isolate mx-auto w-full max-w-4xl overflow-hidden px-6 pb-10 pt-36 sm:pt-44">
        {/* Interactive dot field, radial-masked to the top-right so it never
            fights the left-aligned copy. Reduced-motion renders a still grid. */}
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(120%_80%_at_80%_16%,#000_0%,transparent_66%)]">
          <DotGrid gap={30} dotSize={2} />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <Eyebrow>Reading</Eyebrow>
        </motion.div>
        <h1 className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">
          <SplitText as="span" text="The" trigger="mount" delay={0.05} className="mr-3 inline-block" />
          <SplitText as="span" text="shelf." gradient trigger="mount" delay={0.16} className="inline-block" />
        </h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
          className="mt-8 max-w-xl text-lg leading-relaxed text-white/60"
        >
          Less what is on the machine, more what is on the mind — the honest
          companion to the{' '}
          <Link to="/now" className="text-[#DCF87C] underline-offset-4 hover:underline">
            now
          </Link>{' '}
          and{' '}
          <Link to="/uses" className="text-[#DCF87C] underline-offset-4 hover:underline">
            uses
          </Link>{' '}
          pages. I read around a handful of questions more than any one canon, so
          those come first, honestly. The specific shelf is deliberately still
          filling: I would rather leave it empty than stock it with books I only
          skimmed.
        </motion.p>

        {/* DATELINE — live Berlin time + last revised + what is real so far */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: EASE }}
          className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/40"
        >
          <span className="inline-flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              {awake && !reduce && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#DCF87C] opacity-60" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${awake ? 'bg-[#DCF87C]' : 'bg-white/30'}`}
              />
            </span>
            <ShinyText tone="lime" speed={6} className="font-semibold uppercase tracking-[0.18em]">
              {LOCATION}
            </ShinyText>
            <span className="tabular-nums text-white/55">{time}</span>
          </span>
          <span className="text-white/30">
            Last revised <span className="text-white/55">{updated}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-white/30">
            <AnimatedCounter value={CURRENTS_COUNT} className="tabular-nums text-white/55" />
            real currents
          </span>
          <span className="inline-flex items-center gap-1.5 text-white/30">
            <AnimatedCounter value={SHELF_FILLED_COUNT} className="tabular-nums text-white/55" />
            of{' '}
            <AnimatedCounter
              value={SHELF_FILLED_COUNT + SHELF_OPEN_COUNT}
              className="tabular-nums text-white/55"
            />{' '}
            shelf slots filled
          </span>
        </motion.div>
      </header>

      {/* CURRENTS — the real questions the reading circles. The substance of the
          page, and all honest: each links back to where that thinking already
          lives on the site. */}
      <section className="mx-auto w-full max-w-4xl px-6 py-10">
        <div className="mb-7 border-t border-white/8 pt-8">
          <Reveal>
            <div className="flex items-baseline gap-3">
              <span className="font-display text-sm font-semibold tabular-nums text-[#DCF87C]">01</span>
              <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                What the reading circles
              </h2>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/50">
              Five questions I keep coming back to, product-agnostic on purpose.
              Each one is real and lives somewhere else on the site too — follow
              the link to check it against the work rather than take my word.
            </p>
          </Reveal>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {CURRENTS.map((current, i) => (
            <Reveal key={current.label} delay={i * 0.05}>
              <SpotlightCard className="group h-full">
                <div className="flex h-full flex-col p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]">
                      {current.label}
                    </span>
                    <span className="font-display text-sm tabular-nums text-white/20">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold leading-tight tracking-tight sm:text-2xl">
                    {current.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-white/60">{current.body}</p>
                  <Link
                    to={current.to}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-white/40 transition-colors hover:text-[#DCF87C]"
                  >
                    {current.toLabel}
                    <span
                      aria-hidden
                      className={`transition-transform duration-300 ${reduce ? '' : 'group-hover:translate-x-0.5'}`}
                    >
                      &rarr;
                    </span>
                  </Link>
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* THE SHELF — the specific titles, deliberately still filling. Honest
          open slots, in the same convention the rest of the site uses. */}
      <section className="mx-auto w-full max-w-4xl px-6 py-10">
        <div className="mb-7 border-t border-white/8 pt-8">
          <Reveal>
            <div className="flex items-baseline gap-3">
              <span className="font-display text-sm font-semibold tabular-nums text-[#DCF87C]">02</span>
              <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                The shelf, honestly filling
              </h2>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/50">
              The named titles go here, one area at a time, as they earn the
              space. Every slot is open for now — honest blanks, not invented
              reading. A book arrives only once I can stand behind it.
            </p>
          </Reveal>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {SHELF.map((slot, i) => (
            <Reveal key={slot.area} delay={i * 0.04}>
              <ShelfCard
                area={slot.area}
                title={slot.title}
                author={slot.author}
                note={slot.note}
                placeholder={slot.placeholder}
              />
            </Reveal>
          ))}
        </div>
      </section>

      {/* CLOSING */}
      <section className="mx-auto w-full max-w-4xl px-6 py-16">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 sm:p-10">
            <p className="max-w-2xl font-display text-2xl leading-snug tracking-tight text-white/80 sm:text-3xl">
              What I have actually finished writing lives on the{' '}
              <Link to="/writing" className="text-[#DCF87C] underline-offset-4 hover:underline">
                notes
              </Link>{' '}
              — on building in the open, on working with models, on why every
              piece here is made by hand. Honest because you can check each one
              against the repo. The shelf of other people's books is on its way.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 text-sm">
              <Link
                to="/writing"
                className="rounded-full bg-[#DCF87C] px-5 py-2.5 font-semibold text-black transition hover:brightness-105"
              >
                Read the notes
              </Link>
              <Link
                to="/writing/no-kit-every-piece-by-hand"
                className="rounded-full border border-white/15 px-5 py-2.5 font-semibold text-white/70 transition hover:border-white/30 hover:text-white"
              >
                No kit: every piece by hand
              </Link>
              <Link
                to="/now"
                className="rounded-full border border-white/15 px-5 py-2.5 font-semibold text-white/70 transition hover:border-white/30 hover:text-white"
              >
                What I am on now
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
