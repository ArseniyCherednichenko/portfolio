import { motion, useReducedMotion } from 'framer-motion'
import { AnimatedCounter } from './AnimatedCounter'
import {
  KIND_META,
  type EntryKind,
  type KindCount,
} from '../data/changelog'

// LogShape — the shape of the build log, by kind.
//
// The spine below it reads chapter by chapter; this reads the whole log at a
// glance: of everything that shipped, how much was a component, a page, motion,
// polish, plumbing. It is deliberately about the craft of the site itself — the
// ongoing practice, not any one product — so it de-centres Guided by making the
// page's real subject (the work of building this thing, in the open) visible as
// one honest proportioned bar.
//
// It is also a FILTER. The same `activeKind`/`onPick` the GooeyTabs drive runs
// through here, so the overview and the tabs are two views of one state: pick a
// kind in either and the spine narrows to it. Picking the lit kind again clears
// back to All.
//
// HONESTY: these are counts of *log entries* of each kind, not the live library
// size — the shape of what the changelog documents. The caption says so.
//
// SINGLE-ACCENT DISCIPLINE (the /writing essay of the same name): segments are
// tints of white at rest; the one lime accent is spent only on the selected
// kind, so the bar never becomes a pie-chart of competing colours. Hover lifts
// a segment's tint without spending the accent.

const EASE = [0.16, 1, 0.3, 1] as const

export function LogShape({
  counts,
  total,
  chapterCount,
  activeKind,
  onPick,
  className = '',
}: {
  counts: KindCount[]
  total: number
  chapterCount: number
  activeKind: EntryKind | null
  onPick: (kind: EntryKind | null) => void
  className?: string
}) {
  const reduce = useReducedMotion()

  // Rest tints: a gentle descending staircase of white so stacked segments are
  // legible from one another without any of them pulling colour.
  const rest = (i: number) => 0.15 - i * 0.02

  const toggle = (kind: EntryKind) => onPick(activeKind === kind ? null : kind)

  return (
    <figure
      className={`rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 ${className}`}
      aria-label="The shape of the build log, by kind of work — also a filter for the chapters below."
    >
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <figcaption className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-white/50">
            The shape of the log
          </figcaption>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/35">
            Every entry, by kind &mdash; pick one to filter the chapters.
          </p>
        </div>
        <div className="text-right">
          <AnimatedCounter
            value={total}
            className="font-display text-3xl font-bold leading-none tabular-nums text-white/85 sm:text-4xl"
          />
          <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-white/35">
            entries &middot; {chapterCount} chapters
          </p>
        </div>
      </div>

      {/* THE BAR — one row, the whole log. Each segment's width is its share.
          Decorative (the legend below is the real keyboard control), but clickable
          as a mouse affordance so the proportions themselves are a filter. */}
      <div
        className="mt-6 flex h-16 w-full gap-1 overflow-hidden rounded-2xl"
        role="img"
        aria-hidden
      >
        {counts.map((seg, i) => {
          const isActive = seg.kind === activeKind
          const dimmed = activeKind !== null && !isActive
          const pct = total === 0 ? 0 : (seg.count / total) * 100
          return (
            <motion.button
              type="button"
              tabIndex={-1}
              key={seg.kind}
              onClick={() => toggle(seg.kind)}
              className="group/seg relative flex h-full items-end overflow-hidden rounded-[0.5rem] outline-none"
              style={{
                backgroundColor: isActive
                  ? 'rgba(220,248,124,0.9)'
                  : `rgba(255,255,255,${rest(i)})`,
                opacity: dimmed ? 0.4 : 1,
              }}
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{
                duration: 0.8,
                ease: EASE,
                delay: reduce ? 0 : 0.1 + i * 0.08,
              }}
            >
              {/* A quiet hover lift on non-selected segments — tint, not accent. */}
              {!isActive && (
                <span
                  aria-hidden
                  className="absolute inset-0 bg-white/0 transition-colors duration-300 group-hover/seg:bg-white/[0.08]"
                />
              )}
              <span
                className={`pointer-events-none relative select-none px-3 pb-2 font-display text-xs font-semibold tabular-nums transition-colors ${
                  isActive ? 'text-black/70' : 'text-white/45'
                } ${pct < 9 ? 'hidden sm:inline' : ''}`}
              >
                {seg.count}
              </span>
            </motion.button>
          )
        })}
      </div>

      {/* LEGEND — the real, keyboard-navigable control. Each row toggles its kind
          as the active filter; the selected one carries the single lime accent. */}
      <ul className="mt-6 grid gap-1 sm:grid-cols-2">
        {counts.map((seg, i) => {
          const isActive = seg.kind === activeKind
          const pct = Math.round(seg.share * 100)
          return (
            <li key={seg.kind}>
              <button
                type="button"
                onClick={() => toggle(seg.kind)}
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
                      : `rgba(255,255,255,${rest(i) + 0.08})`,
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block font-display text-[0.95rem] font-semibold leading-snug tracking-tight transition-colors ${
                      isActive ? 'text-white' : 'text-white/70 group-hover:text-white/90'
                    }`}
                  >
                    {KIND_META[seg.kind].label}
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-white/35">
                    {KIND_META[seg.kind].hint}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span
                    className={`block font-display text-sm font-semibold tabular-nums transition-colors ${
                      isActive ? 'text-[#DCF87C]' : 'text-white/40'
                    }`}
                  >
                    {seg.count}
                  </span>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-white/25">
                    {pct}%
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </figure>
  )
}
