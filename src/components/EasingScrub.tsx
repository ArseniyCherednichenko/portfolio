import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

// EasingScrub — a held, scrubbable reading of this site's signature easing
// curve. The EasingDemo on the Craft page plays the same curve at full speed;
// this is its honest companion: it stops time, hands you the playhead, and lets
// you stand anywhere in the move to read exactly how far the eased output has
// travelled versus the clock.
//
// Honest by construction. The curve is the real `EASE` constant used across the
// codebase — cubic-bezier(0.16, 1, 0.3, 1) — nothing invented, no metric, no
// claim: just the one shape made inspectable. The whole point you can feel on
// this page (quick to commit, slow to settle) is here as a number you can read.

const LIME = '#DCF87C'
// The site's signature curve, as the four cubic-bezier control values. Kept in
// one place so the plot, the readout and the travel tracks can never disagree.
const EASE = [0.16, 1, 0.3, 1] as const
const [X1, Y1, X2, Y2] = EASE
// The real travel time used for a transition across the site, so the play head
// advances at the same clock the rest of the motion runs on.
const TRAVEL_MS = 900

// A correct cubic-bezier evaluator: given a fraction of the TIME (x), solve for
// the Bézier parameter with a few Newton steps, then return the eased OUTPUT
// (y). This is the same math the browser runs for `cubic-bezier(...)`; doing it
// by hand lets us read the output as a live number rather than only feel it.
function makeEasing(x1: number, y1: number, x2: number, y2: number) {
  const A = (a: number, b: number) => 1 - 3 * b + 3 * a
  const B = (a: number, b: number) => 3 * b - 6 * a
  const C = (a: number) => 3 * a
  const calc = (t: number, a: number, b: number) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t
  const slope = (t: number, a: number, b: number) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a)
  const solveForT = (x: number) => {
    let t = x
    for (let i = 0; i < 8; i++) {
      const err = calc(t, x1, x2) - x
      if (Math.abs(err) < 1e-6) break
      const d = slope(t, x1, x2)
      if (Math.abs(d) < 1e-6) break
      t -= err / d
    }
    return Math.min(1, Math.max(0, t))
  }
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    return calc(solveForT(x), y1, y2)
  }
}

const easeFn = makeEasing(X1, Y1, X2, Y2)

// The eased curve as an SVG path in a 100×100 box with progress drawn upward
// (so a higher output sits higher). Derived straight from the control values.
const CURVE_D = `M0,100 C${X1 * 100},${100 - Y1 * 100} ${X2 * 100},${100 - Y2 * 100} 100,0`

const pct = (v: number) => `${Math.round(v * 100)}%`

export function EasingScrub() {
  const reduce = useReducedMotion()
  const [t, setT] = useState(0.35)
  const [playing, setPlaying] = useState(false)
  const raf = useRef<number | null>(null)
  const startRef = useRef<number | null>(null)

  const eased = easeFn(t)
  // The felt gap at this instant: how far ahead (or behind) the eased move is of
  // the clock. Near the start it is ahead; it never trails because this curve
  // front-loads the distance.
  const lead = eased - t

  // Drive the play head with the real travel clock. Time advances linearly —
  // that is the whole lesson: the clock is even, the output is not.
  const stop = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current)
    raf.current = null
    startRef.current = null
    setPlaying(false)
  }, [])

  useEffect(() => {
    if (!playing) return
    // Reduced motion: no travel. Jump to the end so the reading is still there
    // to scrub back through, but nothing animates.
    if (reduce) {
      setT(1)
      setPlaying(false)
      return
    }
    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now
      const elapsed = now - startRef.current
      const next = Math.min(1, elapsed / TRAVEL_MS)
      setT(next)
      if (next >= 1) {
        raf.current = null
        startRef.current = null
        setPlaying(false)
        return
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current)
      raf.current = null
      startRef.current = null
    }
  }, [playing, reduce])

  // Clean up any in-flight frame on unmount.
  useEffect(() => stop, [stop])

  const play = () => {
    stop()
    setT(0)
    // Let the reset paint before the clock starts.
    requestAnimationFrame(() => setPlaying(true))
  }

  const onScrub = (value: number) => {
    if (playing) stop()
    setT(value)
  }

  const cx = t * 100
  const curveY = 100 - eased * 100
  const lineY = 100 - t * 100

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
        {/* The curve, held. A faint diagonal is the clock (linear); the lime
            curve is the output. Guides drop from the current time to both, so
            the gap between them is the thing you are reading. */}
        <div className="relative">
          <svg
            viewBox="-6 -6 112 112"
            className="w-full"
            role="img"
            aria-label={`The easing curve cubic-bezier(${X1}, ${Y1}, ${X2}, ${Y2}). At ${pct(
              t,
            )} of the time, the move is ${pct(eased)} complete.`}
          >
            {/* frame */}
            <rect x="0" y="0" width="100" height="100" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
            {/* clock (linear reference) */}
            <line x1="0" y1="100" x2="100" y2="0" stroke="rgba(255,255,255,0.16)" strokeWidth="1" strokeDasharray="3 3" />
            {/* guides from the current time */}
            <line x1={cx} y1="100" x2={cx} y2={curveY} stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
            <line x1="0" y1={curveY} x2={cx} y2={curveY} stroke={`${LIME}55`} strokeWidth="0.8" />
            {/* the eased curve */}
            <path d={CURVE_D} fill="none" stroke={LIME} strokeWidth="2.5" strokeLinecap="round" />
            {/* clock point (where a linear move would be) */}
            <circle cx={cx} cy={lineY} r="2.6" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" />
            {/* output point on the curve */}
            <circle cx={cx} cy={curveY} r="3.6" fill={LIME} />
          </svg>
          <div className="mt-2 flex justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-white/30">
            <span>time starts</span>
            <span>time ends</span>
          </div>
        </div>

        {/* The felt result: two travel tracks at the same instant. The clock dot
            moves evenly; the eased dot is already most of the way there. */}
        <div className="space-y-6">
          <TravelTrack label="clock" value={t} tone="muted" />
          <TravelTrack label="eased" value={eased} tone="lime" />

          <p className="text-sm leading-relaxed text-white/60">
            At <span className="font-semibold tabular-nums text-white/85">{pct(t)}</span> of the
            time, the eased move is{' '}
            <span className="font-semibold tabular-nums text-[#DCF87C]">{pct(eased)}</span> done —{' '}
            {lead > 0.01 ? (
              <>
                already <span className="tabular-nums text-white/85">{pct(lead)}</span> ahead of the
                clock.
              </>
            ) : (
              <>right on the clock at the very ends, where the curve pins to it.</>
            )}
          </p>
        </div>
      </div>

      {/* The playhead + controls */}
      <div className="mt-8 space-y-4">
        <label className="block">
          <span className="sr-only">
            Scrub the easing curve — time from zero to one hundred percent
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={t}
            onChange={(e) => onScrub(Number(e.target.value))}
            aria-valuetext={`${pct(t)} of the time, ${pct(eased)} complete`}
            className="ease-scrub w-full"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={playing ? stop : play}
            className="inline-flex items-center gap-2 rounded-full bg-[#DCF87C] px-5 py-2 text-sm font-semibold text-black transition-transform duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            <span aria-hidden>{playing ? '■' : '▶'}</span>
            {playing ? 'Stop' : reduce ? 'Jump to end' : 'Play it through'}
          </button>
          <span className="font-mono text-xs text-white/40">
            cubic-bezier({X1}, {Y1}, {X2}, {Y2})
          </span>
        </div>
      </div>

      {/* Scoped styling for the native range so the playhead reads as part of
          the piece rather than a browser default. */}
      <style>{`
        .ease-scrub { -webkit-appearance: none; appearance: none; height: 4px; border-radius: 9999px; background: rgba(255,255,255,0.12); outline: none; }
        .ease-scrub::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 18px; height: 18px; border-radius: 9999px; background: ${LIME}; border: 3px solid #000; box-shadow: 0 0 16px rgba(220,248,124,0.5); cursor: pointer; }
        .ease-scrub::-moz-range-thumb { width: 18px; height: 18px; border-radius: 9999px; background: ${LIME}; border: 3px solid #000; box-shadow: 0 0 16px rgba(220,248,124,0.5); cursor: pointer; }
        .ease-scrub:focus-visible::-webkit-slider-thumb { outline: 2px solid ${LIME}; outline-offset: 2px; }
        .ease-scrub:focus-visible::-moz-range-thumb { outline: 2px solid ${LIME}; outline-offset: 2px; }
      `}</style>
    </div>
  )
}

// One travel track: a dot sitting at `value` along a rail, with a live percent.
// No motion of its own — it is wherever the playhead has put it, so scrubbing
// reads as a single truth across the plot and the two tracks.
function TravelTrack({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'muted' | 'lime'
}) {
  return (
    <div className="flex items-center gap-4">
      <span className="w-14 shrink-0 font-mono text-xs text-white/40">{label}</span>
      <div className="relative h-2 flex-1 rounded-full bg-white/[0.06]">
        <div
          className={`absolute top-1/2 h-2 -translate-y-1/2 rounded-full ${
            tone === 'lime' ? 'bg-[#DCF87C]/30' : 'bg-white/10'
          }`}
          style={{ left: 0, width: `${value * 100}%` }}
        />
        <span
          className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full ${
            tone === 'lime'
              ? 'bg-[#DCF87C] shadow-[0_0_16px_rgba(220,248,124,0.55)]'
              : 'border border-white/50 bg-black'
          }`}
          style={{ left: `${value * 100}%` }}
        />
      </div>
      <span className="w-10 shrink-0 text-right font-mono text-xs tabular-nums text-white/55">
        {pct(value)}
      </span>
    </div>
  )
}
