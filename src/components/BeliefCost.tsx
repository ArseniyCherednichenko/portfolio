import { useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

// BeliefCost — "What each belief costs" for the /principles page.
//
// The manifesto above states eight principles and links each to where it holds
// up in the real work. This instrument says the quieter, harder thing: a
// principle is only real if you keep it when it is expensive, so every belief
// gets its honest PULL — the force that makes it costly to hold — set beside the
// HOLD, how I keep it anyway. Stating the cost is part of stating the belief
// truthfully; a principle with no named cost is a slogan.
//
// HONESTY: there is no data and no metric here. The pull/hold lines are my own
// reflection, grounded in the trade-offs the principles already imply (ship vs
// sweat, breadth vs depth, build-by-hand vs speed), written in the first person
// — not invented facts, not a self-score.
//
// MECHANIC (deliberately not the Range "two nodes on a gradient line" idiom, nor
// the hover-only AttentionBar): a persistent, keyboard-navigable SELECTION. The
// left column is a roving-tabindex list of the eight beliefs; the right panel
// reads the selected one's cost and resolution, and stays put until you pick
// another. Arrow keys / Home / End move the selection and the focus together.
//
// SINGLE-ACCENT DISCIPLINE: white at rest, the one lime accent spent only on the
// selected row and on the "how I hold it" resolution — the thing the panel wants
// you to land on.

const EASE = [0.16, 1, 0.3, 1] as const

export interface BeliefCostItem {
  id: string
  n: string
  title: string
  pull: string
  hold: string
}

export function BeliefCost({
  items,
  className = '',
}: {
  items: readonly BeliefCostItem[]
  className?: string
}) {
  const reduce = useReducedMotion()
  const [selected, setSelected] = useState(0)
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([])

  const active = items[selected] ?? items[0]

  // Roving tabindex: arrows move selection AND focus together, wrapping, so the
  // list behaves like a real single-select listbox under the keyboard.
  function onKeyDown(e: React.KeyboardEvent) {
    let next = selected
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (selected + 1) % items.length
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (selected - 1 + items.length) % items.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = items.length - 1
    else return
    e.preventDefault()
    setSelected(next)
    btnRefs.current[next]?.focus()
  }

  return (
    <div
      className={`grid gap-6 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-10 ${className}`}
    >
      {/* THE BELIEFS — a roving-tabindex single-select list. */}
      <div
        role="listbox"
        aria-label="Beliefs — pick one to read what it costs to hold"
        aria-orientation="vertical"
        onKeyDown={onKeyDown}
        className="flex flex-col gap-0.5"
      >
        {items.map((it, i) => {
          const on = i === selected
          return (
            <button
              key={it.id}
              ref={(el) => {
                btnRefs.current[i] = el
              }}
              role="option"
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              onClick={() => setSelected(i)}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 ${
                on ? 'bg-[#DCF87C]/[0.06]' : 'hover:bg-white/[0.03]'
              }`}
            >
              {/* The mark doubles as a selection rule — it stretches and lights
                  lime on the active row, the same vocabulary as the spine above. */}
              <span
                aria-hidden
                className={`h-px shrink-0 transition-all duration-300 ${
                  on ? 'w-7 bg-[#DCF87C]' : 'w-3.5 bg-white/20 group-hover:w-5 group-hover:bg-white/40'
                }`}
              />
              <span
                className={`shrink-0 font-display text-xs font-semibold tabular-nums transition-colors ${
                  on ? 'text-[#DCF87C]' : 'text-white/35 group-hover:text-white/60'
                }`}
              >
                {it.n}
              </span>
              <span
                className={`min-w-0 flex-1 truncate text-sm transition-colors ${
                  on ? 'text-white/90' : 'text-white/50 group-hover:text-white/80'
                }`}
              >
                {it.title.replace(/\.$/, '')}
              </span>
            </button>
          )
        })}
      </div>

      {/* THE COST — the selected belief's pull, then how I hold it. Cross-fades
          as the selection changes; a fixed enough frame that the page never
          lurches. */}
      <div className="relative min-h-[18rem] border-t border-white/10 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            <span className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-[#DCF87C]/70">
              {active.n}
            </span>
            <h3 className="mt-3 font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              {active.title}
            </h3>

            {/* The pull — the honest cost. Set plainly, slightly recessed, so it
                reads as the force to be answered rather than the answer. */}
            <div className="mt-6">
              <span className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-white/40">
                The pull against it
              </span>
              <p className="mt-2 text-[15px] leading-relaxed text-white/60">{active.pull}</p>
            </div>

            {/* The hold — the resolution. The one lime accent lands here, on the
                left rule and the label, because this is the thing the panel wants
                you to leave with. */}
            <div className="mt-6 border-l-2 border-[#DCF87C]/50 pl-4">
              <span className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#DCF87C]">
                How I hold it anyway
              </span>
              <p className="mt-2 text-[15px] leading-relaxed text-white/80">{active.hold}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
