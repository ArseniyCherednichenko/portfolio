import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ATTENTION } from '../data/now'

// AttentionBar — "the shape of the week" for the /now page.
//
// The focus grid below it lists what the current focuses ARE; this shows roughly
// how BIG each one is, so Guided reads as one slice among several rather than the
// whole of the week. That de-centering is the whole point of the page, and here
// it is shown rather than asserted: one honest bar, Guided taking its real share
// and no more.
//
// HONESTY: the shares are a rough self-report, by feel — there is no time sheet
// behind them, and the caption says so plainly. They sum to 100 only so the bar
// reads cleanly, not as a claim of precision.
//
// SINGLE-ACCENT DISCIPLINE (the /writing essay of the same name): the segments
// are tints of white at rest; the one lime accent is spent only on whatever is
// hovered or focused, so attention has somewhere to land without the bar turning
// into a pie-chart of competing colours.

const EASE = [0.16, 1, 0.3, 1] as const

export function AttentionBar({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion()
  // Which slice is lit. Hover or keyboard focus sets it; nothing lit at rest.
  const [active, setActive] = useState<string | null>(null)

  const total = ATTENTION.reduce((sum, s) => sum + s.share, 0)
  const activeSeg = ATTENTION.find((s) => s.key === active) ?? null

  // Rest tints: a gentle descending staircase of white so the stacked segments
  // are legible from one another without any of them pulling colour.
  const rest = (i: number) => 0.14 - i * 0.018

  return (
    <figure
      className={`rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 ${className}`}
      aria-label="The shape of a typical week, by feel: a rough split of where my attention goes right now."
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <figcaption className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-white/50">
          The shape of a week
        </figcaption>
        <span className="text-[13px] text-white/35">roughly, by feel</span>
      </div>

      {/* THE BAR — one row, the whole week. Each segment's width is its share. */}
      <div
        className="mt-5 flex h-16 w-full gap-1 overflow-hidden rounded-2xl"
        role="img"
        aria-hidden
        onMouseLeave={() => setActive(null)}
      >
        {ATTENTION.map((seg, i) => {
          const isActive = seg.key === active
          const dimmed = active !== null && !isActive
          const pct = (seg.share / total) * 100
          return (
            <motion.div
              key={seg.key}
              className="relative flex h-full items-end overflow-hidden rounded-[0.5rem]"
              style={{
                backgroundColor: isActive
                  ? 'rgba(220,248,124,0.9)'
                  : `rgba(255,255,255,${rest(i)})`,
                opacity: dimmed ? 0.4 : 1,
              }}
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: EASE, delay: reduce ? 0 : 0.1 + i * 0.08 }}
              onMouseEnter={() => setActive(seg.key)}
            >
              {/* The share, printed inside the segment once it is wide enough. */}
              <span
                className={`pointer-events-none select-none px-3 pb-2 font-display text-xs font-semibold tabular-nums transition-colors ${
                  isActive ? 'text-black/70' : 'text-white/45'
                } ${pct < 10 ? 'hidden sm:inline' : ''}`}
              >
                {seg.share}
              </span>
            </motion.div>
          )
        })}
      </div>

      {/* LEGEND — a real, keyboard-navigable list of the slices. Hover or focus a
          row to light its segment above and surface its one honest line. */}
      <ul className="mt-6 flex flex-col gap-1">
        {ATTENTION.map((seg, i) => {
          const isActive = seg.key === active
          return (
            <li key={seg.key}>
              <button
                type="button"
                onMouseEnter={() => setActive(seg.key)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(seg.key)}
                onBlur={() => setActive(null)}
                aria-pressed={isActive}
                className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 ${
                  isActive
                    ? 'border-[#DCF87C]/30 bg-[#DCF87C]/[0.06]'
                    : 'border-transparent hover:bg-white/[0.03]'
                }`}
              >
                <span
                  aria-hidden
                  className="h-3 w-3 shrink-0 rounded-[0.25rem] transition-colors"
                  style={{
                    backgroundColor: isActive
                      ? '#DCF87C'
                      : `rgba(255,255,255,${rest(i) + 0.06})`,
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block font-display text-[0.95rem] font-semibold leading-snug tracking-tight transition-colors ${
                      isActive ? 'text-white' : 'text-white/70 group-hover:text-white/90'
                    }`}
                  >
                    {seg.name}
                  </span>
                </span>
                <span
                  className={`shrink-0 font-display text-sm font-semibold tabular-nums transition-colors ${
                    isActive ? 'text-[#DCF87C]' : 'text-white/30'
                  }`}
                >
                  {seg.share}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {/* The note for whatever is lit — a fixed-height slot so the layout never
          jumps as it swaps, with a steady resting line when nothing is lit. */}
      <p className="mt-4 min-h-[2.75rem] border-t border-white/10 pt-4 text-[13px] leading-relaxed text-white/45">
        {activeSeg ? (
          <motion.span
            key={activeSeg.key}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="block"
          >
            <span className="font-semibold text-white/65">{activeSeg.name}.</span>{' '}
            {activeSeg.note}
          </motion.span>
        ) : (
          <span className="block">
            A rough split by feel, not a time sheet. Guided takes the most, but it
            is one slice of the week, not the whole of it &mdash; which is the
            point of this page.
          </span>
        )}
      </p>
    </figure>
  )
}
