import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { auroraPalette, berlinFractionalHour, type AuroraPalette } from '../lib/daylight'

// Ambient animated background: slow-drifting blurred colour fields behind
// everything. Defaults to the site-wide `fixed` layer in Layout; pass `scoped`
// to pin it to a positioned parent instead (e.g. a single full-bleed scene on
// the reel), where it fills that box rather than the viewport.
//
// The field is alive in two senses. It drifts — three blobs wander on their own
// slow loops — and it keeps Berlin time: the two wandering hues shift with the
// hour of the day in Berlin, cool and dim through the night, warm at dawn,
// bright and green at midday, amber through golden hour, violet at dusk, while
// the lime anchor blob stays lime so the site always looks like itself. The
// shift is deliberately quiet (blobs blurred to 140px at low opacity), a thing
// that rewards a second look rather than announcing itself, and it agrees with
// every other place on the site that already tells the Berlin time.
//
// Under prefers-reduced-motion the drift is dropped entirely — the blobs sit
// still at their anchor positions — but the field still wears the right colour
// for the hour, because that is composition, not motion. Colour eases gently in
// both paths; only spatial drift is a reduced-motion concern.

// Stable per-blob drift paths, declared once at module scope so re-renders
// (the palette refreshes each minute) never hand Framer Motion fresh array
// identities and restart the loops mid-drift.
const DRIFT = {
  a: { x: [0, 80, -40, 0], y: [0, 60, 20, 0], duration: 24 },
  b: { x: [0, -60, 30, 0], y: [0, -40, 10, 0], duration: 28 },
  c: { x: [0, 40, -30, 0], y: [0, -20, 30, 0], duration: 32 },
}

// Refresh the palette each minute. The daylight moves far more slowly than that,
// so a one-minute cadence eased over a few seconds reads as a continuous drift
// of colour, never a step.
function useAuroraPalette(): AuroraPalette {
  const [palette, setPalette] = useState(() => auroraPalette(berlinFractionalHour()))
  useEffect(() => {
    const tick = () => setPalette(auroraPalette(berlinFractionalHour()))
    tick() // re-sync on mount in case hydration happened a while ago
    const id = window.setInterval(tick, 60_000)
    return () => window.clearInterval(id)
  }, [])
  return palette
}

export function Aurora({ scoped = false }: { scoped?: boolean } = {}) {
  const reduce = useReducedMotion()
  const palette = useAuroraPalette()

  const container = `pointer-events-none overflow-hidden ${
    scoped ? 'absolute inset-0' : 'fixed inset-0 -z-10'
  }`

  // Reduced motion: no drift, no loop — just the still, correctly-lit field. A
  // long colour transition keeps the hourly hue shift from ever being a hard
  // cut, since a slow tint is not the kind of motion the preference guards.
  if (reduce) {
    return (
      <div aria-hidden className={container}>
        <div
          className="absolute -top-1/3 left-1/4 h-[60vmax] w-[60vmax] rounded-full blur-[140px] transition-[background-color] duration-[4000ms] ease-in-out"
          style={{ backgroundColor: palette.a }}
        />
        <div
          className="absolute top-1/2 right-1/5 h-[50vmax] w-[50vmax] rounded-full blur-[140px] transition-[background-color] duration-[4000ms] ease-in-out"
          style={{ backgroundColor: palette.b }}
        />
        <div
          className="absolute bottom-0 left-1/3 h-[45vmax] w-[45vmax] rounded-full blur-[150px] transition-[background-color] duration-[4000ms] ease-in-out"
          style={{ backgroundColor: palette.c }}
        />
      </div>
    )
  }

  return (
    <div aria-hidden className={container}>
      <motion.div
        className="absolute -top-1/3 left-1/4 h-[60vmax] w-[60vmax] rounded-full blur-[140px]"
        initial={false}
        animate={{ x: DRIFT.a.x, y: DRIFT.a.y, backgroundColor: palette.a }}
        transition={{
          x: { duration: DRIFT.a.duration, repeat: Infinity, ease: 'easeInOut' },
          y: { duration: DRIFT.a.duration, repeat: Infinity, ease: 'easeInOut' },
          backgroundColor: { duration: 5, ease: 'easeInOut' },
        }}
      />
      <motion.div
        className="absolute top-1/2 right-1/5 h-[50vmax] w-[50vmax] rounded-full blur-[140px]"
        initial={false}
        animate={{ x: DRIFT.b.x, y: DRIFT.b.y, backgroundColor: palette.b }}
        transition={{
          x: { duration: DRIFT.b.duration, repeat: Infinity, ease: 'easeInOut' },
          y: { duration: DRIFT.b.duration, repeat: Infinity, ease: 'easeInOut' },
          backgroundColor: { duration: 5, ease: 'easeInOut' },
        }}
      />
      <motion.div
        className="absolute bottom-0 left-1/3 h-[45vmax] w-[45vmax] rounded-full blur-[150px]"
        initial={false}
        animate={{ x: DRIFT.c.x, y: DRIFT.c.y, backgroundColor: palette.c }}
        transition={{
          x: { duration: DRIFT.c.duration, repeat: Infinity, ease: 'easeInOut' },
          y: { duration: DRIFT.c.duration, repeat: Infinity, ease: 'easeInOut' },
          backgroundColor: { duration: 5, ease: 'easeInOut' },
        }}
      />
    </div>
  )
}
