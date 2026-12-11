import { useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { getStayingReading } from '../data/now'

// StayingPower — "What survives the staleness" for the /now page.
//
// The defining honesty of a now page is that it decays: it is true the day it
// is written and quietly less true every day after, and the page says that out
// loud in its dateline. This instrument turns that honesty into a reading. It
// asks, line by line, which of the current focuses are decay-proof — the
// standing things that will still be true long past this revision — and which
// are true only for this stretch and should be the first to distrust once the
// date is old.
//
// It de-centres Guided by construction: Guided sits near the lasting end, but so
// does the open workbench, and the school line — the one with the firmest expiry
// — sits well down the spectrum. No single focus is framed as the whole of the
// moment, and the most durable thing on the page is a practice, not a product.
//
// HONESTY: every position is the by-feel `staying` value already written on the
// focus in now.ts, not a tracked or scored figure, and the caption says so. The
// row is placed by that value and nothing else; "lasting" vs "passing" is only
// that value compared to one shared threshold (getStayingReading), so the
// visual, the tint and the summary count can never disagree.
//
// SINGLE-ACCENT DISCIPLINE: rows are tints of white at rest; the one lime accent
// is spent only on whatever row is selected — its marker on the track and its
// note below. Under prefers-reduced-motion the draw-in and the marker spring
// collapse to a still, composed reading.

const EASE = [0.16, 1, 0.3, 1] as const
const LIME = '#DCF87C'

export function StayingPower({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion()
  const { focuses, lasting, passing } = getStayingReading()

  // Which focus is read out. Selection is persistent (not hover), so the note
  // and the lit marker hold still while you read them; nothing is lit at rest.
  const [active, setActive] = useState<number | null>(null)
  const activeFocus = active === null ? null : focuses[active]
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([])

  // Roving single-select: arrows move the selection and the focus together,
  // Home/End jump to the ends, and the list wraps. A plain click selects too.
  function move(to: number) {
    const next = (to + focuses.length) % focuses.length
    setActive(next)
    rowRefs.current[next]?.focus()
  }
  function onKeyDown(e: React.KeyboardEvent, i: number) {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        e.preventDefault()
        move(i + 1)
        break
      case 'ArrowUp':
      case 'ArrowLeft':
        e.preventDefault()
        move(i - 1)
        break
      case 'Home':
        e.preventDefault()
        move(0)
        break
      case 'End':
        e.preventDefault()
        move(focuses.length - 1)
        break
    }
  }

  return (
    <figure
      className={`rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 ${className}`}
      aria-label="What survives the page going stale: each current focus placed, by feel, on a spectrum from true only this stretch to true long past this revision."
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <figcaption className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-white/50">
          What survives the staleness
        </figcaption>
        <span className="text-[13px] text-white/35">by feel</span>
      </div>

      {/* The framing: why this reading belongs on a now page at all. */}
      <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-white/45">
        A now page is honest because it decays. So rather than pretend otherwise,
        this asks which of these focuses are decay-proof &mdash; still true long
        after the dateline above goes old &mdash; and which are true only for this
        stretch, the first lines to distrust once the date is stale.
      </p>

      {/* The axis ends, named once above the rows so every track reads against
          the same scale. */}
      <div className="mt-6 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-white/30">
        <span>True this stretch</span>
        <span>True long past it</span>
      </div>

      {/* THE ROWS — a roving-tabindex single-select list. Each row names a focus
          and plots its staying value as a marker along a shared track. */}
      <ul
        role="listbox"
        aria-label="Current focuses by how well they survive the page going stale"
        className="mt-2 flex flex-col"
      >
        {focuses.map((f, i) => {
          const isActive = i === active
          const pct = Math.round(f.staying * 100)
          return (
            <li key={f.label} role="presentation">
              <button
                ref={(el) => {
                  rowRefs.current[i] = el
                }}
                type="button"
                role="option"
                aria-selected={isActive}
                tabIndex={active === null ? (i === 0 ? 0 : -1) : isActive ? 0 : -1}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={`group grid w-full grid-cols-1 items-center gap-x-5 gap-y-3 rounded-2xl border px-4 py-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 sm:grid-cols-[minmax(0,11rem)_1fr] ${
                  isActive
                    ? 'border-[#DCF87C]/30 bg-[#DCF87C]/[0.05]'
                    : 'border-transparent hover:bg-white/[0.03]'
                }`}
              >
                {/* Label: the focus's category and one-line title. */}
                <span className="min-w-0">
                  <span
                    className={`block text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                      isActive ? 'text-[#DCF87C]' : 'text-white/40'
                    }`}
                  >
                    {f.label}
                  </span>
                  <span
                    className={`mt-1 block font-display text-[0.95rem] font-semibold leading-snug tracking-tight transition-colors ${
                      isActive ? 'text-white' : 'text-white/70 group-hover:text-white/90'
                    }`}
                  >
                    {f.title}
                  </span>
                </span>

                {/* Track: a faint baseline with gridlines at the quarter marks,
                    and the marker plotted at the staying value. */}
                <span aria-hidden className="relative block h-7 w-full">
                  {/* Baseline. */}
                  <span className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-white/10" />
                  {/* Quarter gridlines, so a position reads against the scale. */}
                  {[0.25, 0.5, 0.75].map((g) => (
                    <span
                      key={g}
                      className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-white/[0.08]"
                      style={{ left: `${g * 100}%` }}
                    />
                  ))}
                  {/* The marker. Its horizontal travel draws in on first view; a
                      lit ring appears only when the row is selected. */}
                  <motion.span
                    className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                    style={{ left: `${pct}%` }}
                    initial={reduce ? false : { left: '0%', opacity: 0 }}
                    whileInView={{ left: `${pct}%`, opacity: 1 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.7, ease: EASE, delay: reduce ? 0 : 0.1 + i * 0.07 }}
                  >
                    {isActive && !reduce && (
                      <motion.span
                        layoutId="staying-ring"
                        aria-hidden
                        className="absolute h-5 w-5 rounded-full"
                        style={{ backgroundColor: `${LIME}26` }}
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    )}
                    <span
                      className="relative h-2.5 w-2.5 rounded-full transition-colors"
                      style={{
                        backgroundColor: isActive ? LIME : 'rgba(255,255,255,0.45)',
                      }}
                    />
                  </motion.span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {/* The note for whatever is selected — a fixed-height slot so the layout
          never jumps, with a resting line that states the honest tally. */}
      <p className="mt-5 min-h-[3.25rem] border-t border-white/10 pt-4 text-[13px] leading-relaxed text-white/45">
        {activeFocus ? (
          <motion.span
            key={activeFocus.label}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="block"
          >
            <span className="font-semibold text-white/65">
              {activeFocus.title}
              {' — '}
              <span className={activeFocus.lasting ? 'text-[#DCF87C]' : 'text-white/55'}>
                {activeFocus.lasting ? 'lasting' : 'true this stretch'}
              </span>
              .
            </span>{' '}
            {activeFocus.stayNote}
          </motion.span>
        ) : (
          <span className="block">
            A reading by feel, not a tracked figure.{' '}
            <span className="text-white/60">
              {lasting} of these {focuses.length} should still be true when this
              snapshot is stale; {passing} are true only for this stretch
            </span>{' '}
            &mdash; and the most decay-proof line here is a practice, not a
            product, which is the point of this page.
          </span>
        )}
      </p>
    </figure>
  )
}
