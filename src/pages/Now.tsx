import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SpotlightCard } from '../components/SpotlightCard'
import { ShinyText } from '../components/ShinyText'
import { Ribbons } from '../components/Ribbons'
import { DayArc } from '../components/DayArc'
import { AttentionBar } from '../components/AttentionBar'
import { StayingPower } from '../components/StayingPower'
import { FocusRotator } from '../components/FocusRotator'
import { Modal } from '../components/Modal'
import { Seo } from '../components/Seo'
import { useBerlinTime } from '../hooks/useBerlinTime'
import { LAST_UPDATED, LOCATION, NOW_ITEMS } from '../data/now'

const EASE = [0.16, 1, 0.3, 1] as const

// Format the ISO LAST_UPDATED date as "1 July 2026" without pulling in a date
// library. Parsed as UTC so the day never shifts by timezone.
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

// A now page is honest precisely because it goes stale — so rather than hide
// that, this reads the age at load and says it out loud. Returns a plain-English
// gap ("today", "3 days ago", "2 months ago") plus a `stale` flag once the
// snapshot passes six weeks, which the dateline uses to warm the wording toward
// a gentle "getting old" rather than pretending it is fresh.
function freshness(iso: string, now: Date): { phrase: string; stale: boolean } {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return { phrase: '', stale: false }
  const then = Date.UTC(y, m - 1, d)
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const days = Math.max(0, Math.round((today - then) / 86_400_000))
  const stale = days > 42
  if (days <= 0) return { phrase: 'today', stale }
  if (days === 1) return { phrase: 'yesterday', stale }
  if (days < 14) return { phrase: `${days} days ago`, stale }
  if (days < 60) return { phrase: `${Math.round(days / 7)} weeks ago`, stale }
  const months = Math.round(days / 30)
  return { phrase: `${months} month${months === 1 ? '' : 's'} ago`, stale }
}

// The /now page: an honest, dated snapshot of what I'm focused on right now.
// A recognised personal-site convention (nownownow.com) — deliberately a
// moment in time, not a permanent bio. It de-centers any single project by
// showing the whole of what a week actually looks like.
export default function Now() {
  const reduce = useReducedMotion()
  const { time, awake } = useBerlinTime()
  const updated = formatUpdated(LAST_UPDATED)
  // Computed at render, so the "how long ago" reads true whenever the page loads
  // — no library, no rebuild needed for it to keep counting up.
  const age = freshness(LAST_UPDATED, new Date())
  // Which focus is opened into its detail dialog. Only items carrying `detail`
  // are openable; the honest "to fill in" placeholder has nothing more to show,
  // so it stays a plain card.
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const active = openIndex === null ? null : NOW_ITEMS[openIndex]

  return (
    <>
      <Seo
        title="Now"
        description="What Arseniy Cherednichenko is focused on right now — building, learning, and thinking about, from Berlin. A dated snapshot, updated by hand."
      />

      {/* HEADER */}
      <header className="relative isolate mx-auto w-full max-w-5xl overflow-hidden px-6 pb-10 pt-36 sm:pt-44">
        {/* Ambient ribbon field: flowing trails that drift, and chase the cursor
            when it moves. pointer-events-none + window listener so the copy stays
            selectable; radial-masked to the top-right so it never fights the
            left-aligned text. This page previously had no ambient motion. */}
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(115%_85%_at_78%_18%,#000_0%,transparent_68%)]">
          <Ribbons listen="window" count={4} />
        </div>
        <div className="lg:grid lg:grid-cols-[1fr_20rem] lg:items-center lg:gap-12">
          <div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <Eyebrow>Now</Eyebrow>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.05, ease: EASE }}
          className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl"
        >
          What I am <GradientText>focused on</GradientText> right now.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
          className="mt-8 max-w-xl text-lg leading-relaxed text-white/60"
        >
          Not a bio, and not everything I have ever done — just a snapshot of
          this stretch. It is a{' '}
          <a
            href="https://nownownow.com/about"
            target="_blank"
            rel="noreferrer"
            className="text-[#DCF87C] underline-offset-4 hover:underline"
          >
            now page
          </a>
          , the kind you update by hand and let go honestly stale between
          revisions.
        </motion.p>

        {/* DATELINE — live Berlin time + last revised */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25, ease: EASE }}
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
            {age.phrase && (
              <span
                className={
                  age.stale
                    ? 'ml-2 rounded-full border border-amber-300/25 px-2 py-0.5 text-[11px] text-amber-200/70'
                    : 'ml-2 rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-white/45'
                }
              >
                {age.phrase}
              </span>
            )}
          </span>
        </motion.div>
          </div>
          {/* PRESENCE DIAL — a day-rhythm at a glance, so the page opens feeling
              present. Below the intro on small screens, beside it on large. */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
            className="mt-12 lg:mt-0"
          >
            <DayArc />
          </motion.div>
        </div>
      </header>

      {/* LIVING REEL — the page's pulse: one real focus at a time on a gentle
          timer, so the snapshot opens feeling present rather than filed. It reads
          the same NOW_ITEMS as the grid below (minus the "to fill in" prompt,
          which is not a current focus), and gives each one equal room — Guided
          included — so no single project is framed as the whole of the week. */}
      <section className="mx-auto w-full max-w-4xl px-6 pt-4">
        <Reveal>
          <FocusRotator items={NOW_ITEMS.filter((item) => !item.placeholder)} />
        </Reveal>
      </section>

      {/* SHAPE OF THE WEEK — the honest companion to the grid below. The grid
          says what the focuses are; this says roughly how big each one is, so
          Guided reads as one slice among several. The page's de-centering thesis,
          shown rather than asserted. */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-4 pt-8">
        <Reveal>
          <Eyebrow>One slice among several</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-5 max-w-xl font-display text-2xl font-semibold leading-snug tracking-tight text-white/85 sm:text-3xl">
            Where the hours actually go.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="mt-7">
            <AttentionBar />
          </div>
        </Reveal>
      </section>

      {/* FOCUS GRID */}
      <section className="mx-auto grid w-full max-w-4xl gap-5 px-6 py-8 sm:grid-cols-2">
        {NOW_ITEMS.map((item, i) => {
          const openable = !!item.detail && !item.placeholder
          return (
            <Reveal key={item.label} delay={i * 0.05}>
              <SpotlightCard className="h-full">
                {/* Stretched-button overlay: the whole card opens the detail
                    dialog. Kept as one control (no nested interactives inside
                    the card) so the semantics stay clean. The placeholder and
                    any link-less item render as a plain card. */}
                {openable && (
                  <button
                    type="button"
                    onClick={() => setOpenIndex(i)}
                    aria-haspopup="dialog"
                    aria-label={`${item.label}: ${item.title} — read more`}
                    className="absolute inset-0 z-10 rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
                  />
                )}
                <div
                  className={`flex h-full flex-col p-6 transition-transform duration-300 sm:p-7 ${
                    openable && !reduce ? 'group-hover:-translate-y-0.5' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]">
                      {item.label}
                    </span>
                    {item.placeholder ? (
                      <span className="rounded-full border border-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/35">
                        To fill in
                      </span>
                    ) : (
                      <span className="font-display text-sm tabular-nums text-white/20">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-4 font-display text-2xl font-semibold leading-tight tracking-tight">
                    {item.title}
                  </h2>
                  <p
                    className={`mt-3 text-[15px] leading-relaxed ${
                      item.placeholder ? 'text-white/40' : 'text-white/60'
                    }`}
                  >
                    {item.body}
                  </p>
                  {openable && (
                    <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-white/35 transition-colors group-hover:text-[#DCF87C]">
                      Read more
                      <span
                        aria-hidden
                        className={`transition-transform duration-300 ${reduce ? '' : 'group-hover:translate-x-0.5'}`}
                      >
                        &rarr;
                      </span>
                    </span>
                  )}
                </div>
              </SpotlightCard>
            </Reveal>
          )
        })}
      </section>

      {/* FOCUS DETAIL DIALOG — an honest elaboration of the opened card, with a
          route out into the rest of the site where one is relevant. */}
      <Modal
        open={active !== null}
        onClose={() => setOpenIndex(null)}
        label={active ? `${active.label}: ${active.title}` : 'Focus'}
      >
        {active && (
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]">
              {active.label}
            </span>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight">
              {active.title}
            </h2>
            <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-white/65">
              {(active.detail ?? [active.body]).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            {active.to && (
              <div className="mt-7">
                <Link
                  to={active.to}
                  onClick={() => setOpenIndex(null)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#DCF87C] px-5 py-2.5 text-sm font-semibold text-black transition hover:brightness-105"
                >
                  {active.toLabel ?? 'See more'}
                  <span aria-hidden>&rarr;</span>
                </Link>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* WHAT SURVIVES THE STALENESS — the honest companion to the grid. The
          dateline up top admits the page decays; this says, line by line, which
          focuses are decay-proof and which are true only for this stretch. It
          reads the same NOW_ITEMS, so it de-centres Guided by construction: the
          most durable thing on the page is a practice, not a product. */}
      <section className="mx-auto w-full max-w-4xl px-6 py-8">
        <Reveal>
          <Eyebrow>The honest part of a dated page</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-5 max-w-xl font-display text-2xl font-semibold leading-snug tracking-tight text-white/85 sm:text-3xl">
            Which of these outlast the date.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="mt-7">
            <StayingPower />
          </div>
        </Reveal>
      </section>

      {/* CLOSING */}
      <section className="mx-auto w-full max-w-4xl px-6 py-16">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 sm:p-10">
            <p className="max-w-2xl font-display text-2xl leading-snug tracking-tight text-white/80 sm:text-3xl">
              This changes as the work does. For the longer story, the path,
              and how I like to work,{' '}
              <Link
                to="/about"
                className="text-[#DCF87C] underline-offset-4 hover:underline"
              >
                read the about page
              </Link>
              .
            </p>
            <div className="mt-8 flex flex-wrap gap-3 text-sm">
              <Link
                to="/work"
                className="rounded-full bg-[#DCF87C] px-5 py-2.5 font-semibold text-black transition hover:brightness-105"
              >
                See the work
              </Link>
              <Link
                to="/playground"
                className="rounded-full border border-white/15 px-5 py-2.5 font-semibold text-white/70 transition hover:border-white/30 hover:text-white"
              >
                Wander the playground
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
