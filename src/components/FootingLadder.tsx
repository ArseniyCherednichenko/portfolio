import { motion, useReducedMotion } from 'framer-motion'
import { DISCIPLINES, getFootingLadder } from '../data/disciplines'

// WHERE I ACTUALLY STAND — the honest footing ladder for the /range page. The
// rest of the page argues that the range is real; this is the counterweight
// that keeps that argument honest. A CV flattens five disciplines into one
// confident line. This says, plainly, that they are not level: two are home
// ground, two are fluent, one is still being learned.
//
// HONESTY: the rungs are derived live from each discipline's `stance` value
// (getFootingLadder), which is drawn straight from the body copy's own
// admissions — iOS says "getting fluent", motion is "my deepest craft". Nothing
// is scored or invented; the filled-pip row is just the ordinal rung made
// visible (home = 3, fluent = 2, learning = 1), not a rating out of anything.
//
// It is a companion control, not a replacement: picking a chip drives the same
// `active` state as the tablist and the web, so every control on the page stays
// in lockstep. Reduced motion strips the stagger and the marker spring, leaving
// a still, composed ladder.

const EASE = [0.16, 1, 0.3, 1] as const

// Pips per rung — the ordinal depth made visible. The ladder is ordered
// most-settled first, so the count is just (total rungs - position).
const PIP_MAX = 3

interface FootingLadderProps {
  active: number
  onSelect: (index: number) => void
}

export function FootingLadder({ active, onSelect }: FootingLadderProps) {
  const reduce = useReducedMotion()
  const rungs = getFootingLadder()

  return (
    <div className="flex flex-col gap-3">
      {rungs.map((rung, ri) => {
        const pips = PIP_MAX - ri
        return (
          <motion.div
            key={rung.id}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: EASE, delay: ri * 0.08 }}
            className="grid items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:grid-cols-[minmax(0,14rem)_1fr] sm:p-6"
          >
            {/* Rung label + the ordinal-depth pips. */}
            <div>
              <div className="flex items-center gap-2.5">
                <span aria-hidden className="flex gap-1">
                  {Array.from({ length: PIP_MAX }).map((_, i) => (
                    <span
                      key={i}
                      className="h-1.5 w-4 rounded-full"
                      style={{
                        backgroundColor: i < pips ? '#DCF87C' : 'rgba(255,255,255,0.12)',
                      }}
                    />
                  ))}
                </span>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                  {rung.label}
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-white/45">{rung.blurb}</p>
            </div>

            {/* The disciplines sitting on this rung, as selectable chips. */}
            <div className="flex flex-wrap gap-2.5 sm:justify-end">
              {rung.disciplines.map((d) => {
                const index = DISCIPLINES.indexOf(d)
                const isActive = index === active
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onSelect(index)}
                    aria-pressed={isActive}
                    className="relative inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors"
                    style={{
                      borderColor: isActive ? d.accent : 'rgba(255,255,255,0.12)',
                      color: isActive ? '#fff' : 'rgba(255,255,255,0.65)',
                    }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="footing-active"
                        transition={
                          reduce
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 400, damping: 34 }
                        }
                        aria-hidden
                        className="absolute inset-0 -z-10 rounded-full"
                        style={{ backgroundColor: `${d.accent}1f` }}
                      />
                    )}
                    <span
                      aria-hidden
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: d.accent }}
                    />
                    {d.tag}
                  </button>
                )
              })}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
