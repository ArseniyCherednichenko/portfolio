import { useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion'

const EASE = [0.16, 1, 0.3, 1] as const

// WanderingPath — an honest visual gloss on the /journey page's clean spine.
//
// The JourneyPath above draws the way here as a tidy rise through a handful of
// waypoints. That is true looking back and false in the moment: learning by
// building is detours, dead ends, and starting the same thing over until it
// holds. This component says that structurally. One route, morphed between two
// readings of the SAME path — "how it felt" (a tangled line that doubles back
// and loops) and "how it reads now" (the clean rise) — sharing a fixed start
// and a fixed "now", because only the middle was ever messy. The morph is the
// whole point: nothing is added or removed, the line just relaxes into the
// story we tell about it.
//
// Honest by construction: no data, no claim, no metric — a drawn metaphor for a
// thing the rest of the site already demonstrates (a build log that grows most
// days, one coherent commit at a time, over a long tail of rebuilds).

// Same count, same endpoints. Index 0 and the last index are identical across
// the two sets, so the start and the "now" stay pinned while the middle moves.
type Pt = readonly [number, number]

const TANGLED: readonly Pt[] = [
  [24, 176], // start — pinned
  [96, 64],
  [186, 196],
  [138, 104], // doubles back left: a real loop in the middle
  [268, 150],
  [230, 46],
  [360, 188],
  [330, 92],
  [470, 150],
  [520, 72],
  [576, 54], // now — pinned
]

const CLEAN: readonly Pt[] = [
  [24, 176], // start — pinned
  [96, 166],
  [172, 150],
  [248, 142],
  [320, 126],
  [392, 112],
  [452, 98],
  [502, 84],
  [540, 72],
  [562, 62],
  [576, 54], // now — pinned
]

// A Catmull-Rom spline through the points, emitted as cubic beziers so the line
// is smooth through every anchor and can thread the tangled loops cleanly.
function spline(pts: readonly Pt[]): string {
  if (pts.length < 2) return ''
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? pts[i + 1]
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

// Linearly blend the two point sets by t (0 = tangled, 1 = clean) and spline it.
function pathAt(t: number): string {
  const pts = CLEAN.map(
    (c, i): Pt => [
      TANGLED[i][0] + (c[0] - TANGLED[i][0]) * t,
      TANGLED[i][1] + (c[1] - TANGLED[i][1]) * t,
    ],
  )
  return spline(pts)
}

const START: Pt = CLEAN[0]
const NOW: Pt = CLEAN[CLEAN.length - 1]

export function WanderingPath({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion()
  // Starts on the clean reading — the tidy story the page opens with — then the
  // reader can pull it back to the truth.
  const [clean, setClean] = useState(true)
  const t = useMotionValue(1)
  const d = useTransform(t, pathAt)

  function set(next: boolean) {
    if (next === clean) return
    setClean(next)
    const target = next ? 1 : 0
    if (reduce) t.set(target)
    else animate(t, target, { duration: 1.15, ease: EASE })
  }

  return (
    <div className={className}>
      {/* Segmented control — two honest readings of the one line. */}
      <div
        role="group"
        aria-label="How to read the path"
        className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1"
      >
        {[
          { key: 'felt', label: 'How it felt', on: !clean },
          { key: 'now', label: 'How it reads now', on: clean },
        ].map((opt) => (
          <button
            key={opt.key}
            type="button"
            aria-pressed={opt.on}
            onClick={() => set(opt.key === 'now')}
            className="relative rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
          >
            {opt.on && (
              <motion.span
                layoutId="wander-seg"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full bg-[#DCF87C]"
              />
            )}
            <span className={opt.on ? 'text-black' : 'text-white/55'}>{opt.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] p-4 sm:p-6">
        <svg
          viewBox="0 0 600 220"
          role="img"
          aria-label={
            clean
              ? 'The path drawn as a clean, steady rise from start to now.'
              : 'The same path drawn as it felt: a tangled line that loops and doubles back before reaching the same now.'
          }
          className="h-auto w-full"
        >
          <defs>
            <linearGradient id="wander-stroke" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(220,248,124,0.35)" />
              <stop offset="55%" stopColor="rgba(220,248,124,0.85)" />
              <stop offset="100%" stopColor="#DCF87C" />
            </linearGradient>
          </defs>

          {/* The line itself. Draws on once when scrolled into view, then morphs
              between the two readings on demand. */}
          <motion.path
            d={d}
            fill="none"
            stroke="url(#wander-stroke)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: 'drop-shadow(0 0 7px rgba(220,248,124,0.3))' }}
            initial={reduce ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: reduce ? 0 : 1.5, ease: EASE }}
          />

          {/* Start — a quiet open ring. */}
          <circle cx={START[0]} cy={START[1]} r={5} fill="#0A0A0A" stroke="rgba(255,255,255,0.4)" strokeWidth={1.5} />
          {/* Now — the lit, pinned end, with a soft reduced-motion-aware pulse. */}
          <circle cx={NOW[0]} cy={NOW[1]} r={5.5} fill="#DCF87C" />
          {!reduce && (
            <motion.circle
              cx={NOW[0]}
              cy={NOW[1]}
              r={5.5}
              fill="none"
              stroke="#DCF87C"
              strokeWidth={1.5}
              initial={{ scale: 1, opacity: 0.6 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
              style={{ transformOrigin: `${NOW[0]}px ${NOW[1]}px` }}
            />
          )}
        </svg>

        <div className="mt-3 flex items-center justify-between px-1 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/35">
          <span>Start</span>
          <span className="text-[#DCF87C]/80">Now</span>
        </div>
      </div>
    </div>
  )
}
