import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

// Newton's disc — the colour-mixing top from a physics classroom, rebuilt with
// honest spin-down and honest colour.
//
// A disc painted in seven spectral wedges. Spin it slowly and you see the
// wedges chase each other round; spin it fast and they vanish — the eye can no
// longer hold any one colour in place, so at every radius it integrates the
// light of all seven arriving in turn, and the whole face settles to the single
// average colour. That average is the point, and it is the honest one: pigments
// are not pure spectral light, so the blend is never white but a pale, faintly
// warm grey — exactly the let-down Newton's own audiences felt. The blended
// swatch here is computed from the real wedge colours in linear light, so it is
// whatever those seven pigments genuinely average to, not a colour typed in.
//
// Distinct from its neighbours in the toys family. The Fidget spinner is about
// a quantity (rpm) decaying; the Turntable is a platter held at a steady speed;
// the Thaumatrope is a two-frame illusion. This one is about a *colour* that
// only exists at speed: the faster it turns, the less there is to see, which is
// the opposite of every other moving thing on the site and the whole reason the
// trick works.
//
// Built as pure inline SVG transformed by hand in the animation loop — the
// painted group's rotation and the blend overlay's opacity are written straight
// to the DOM every frame, never through React state, so a fast spin costs no
// re-renders; only the throttled rpm/blend readout updates React. The spin
// physics is real: a flick or a wrist-throw imparts angular velocity that winds
// down under a viscous drag term plus a small dry-friction shave, and the loop
// idles the instant the disc stops, so a disc at rest costs nothing.
//
// Reduced motion: no coast and nothing turning on its own. The disc is shown
// still, the blended swatch sits permanently beside it, and the control snaps
// the face between its painted wedges and that flat blend with no travel — so
// the lesson (these seven make this grey) is fully there without a single
// moving pixel. Dragging still turns the disc directly, since a drag is the
// visitor's own doing.

interface NewtonDiscProps {
  /** Width/height of the disc in px. */
  size?: number
  className?: string
}

// The seven wedge colours, warm-to-cool, in the order they ring the disc. Rich
// but pigment-plausible, not pure primaries — so the blend reads like a real
// painted top rather than additive light.
const WEDGES = ['#E23B3B', '#EE8A2E', '#F2D23B', '#4FB06A', '#3B82E2', '#5146C8', '#9B4FD0'] as const

// Viscous drag: fraction of angular velocity kept per second (omega *= e^(-k*dt)).
const DRAG = 0.78
// Dry friction: deg/s shaved off each second, so it parks rather than crawling forever.
const COULOMB = 70
// Below this |omega| (deg/s) the disc is treated as stopped.
const STOP = 10
// A spin from the button, deg/s. ~2400 deg/s = 400 rpm.
const FLICK_MIN = 1700
const FLICK_MAX = 2600
// Cap on a wrist-throw so a frantic drag stays physical.
const MAX_OMEGA = 4200
// The disc reads as fully blended between these angular speeds (deg/s).
const FUSE_LO = 300
const FUSE_HI = 1600

// Shortest signed difference between two angles (deg), in (-180, 180].
function angleDelta(to: number, from: number): number {
  let d = (to - from) % 360
  if (d > 180) d -= 360
  if (d < -180) d += 360
  return d
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

// sRGB <-> linear-light helpers, so the fused colour is averaged the way the eye
// integrates light (in linear space), not by naively averaging gamma-encoded bytes.
function srgbToLinear(c: number): number {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}
function linearToSrgb(l: number): number {
  const s = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055
  return Math.round(Math.min(1, Math.max(0, s)) * 255)
}
function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function NewtonDisc({ size = 240, className = '' }: NewtonDiscProps) {
  const reduce = useReducedMotion()
  const id = useId()
  const [rpm, setRpm] = useState(0)
  const [blend, setBlend] = useState(0) // 0..100, the fused percentage
  const [spinning, setSpinning] = useState(false)
  // Reduced-motion only: a held toggle between the painted wedges and the blend.
  const [revealBlend, setRevealBlend] = useState(false)

  const groupRef = useRef<SVGGElement>(null)
  const overlayRef = useRef<SVGCircleElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  // Live physics kept in refs so the loop never leans on React.
  const rotation = useRef(0) // current angle, deg
  const omega = useRef(0) // angular velocity, deg/s
  const rafRef = useRef<number | null>(null)
  const lastTs = useRef(0)
  const readoutTs = useRef(0)

  // Drag bookkeeping.
  const dragging = useRef(false)
  const pointerId = useRef<number | null>(null)
  const lastAngle = useRef(0)
  const samples = useRef<{ t: number; rot: number }[]>([])

  // The honest average of the seven wedges, computed once in linear light.
  const fused = useMemo(() => {
    let lr = 0
    let lg = 0
    let lb = 0
    for (const hex of WEDGES) {
      const [r, g, b] = hexToRgb(hex)
      lr += srgbToLinear(r)
      lg += srgbToLinear(g)
      lb += srgbToLinear(b)
    }
    const n = WEDGES.length
    const r = linearToSrgb(lr / n)
    const g = linearToSrgb(lg / n)
    const b = linearToSrgb(lb / n)
    return `rgb(${r}, ${g}, ${b})`
  }, [])

  // The seven wedge <path> d-strings, each a pie slice from the centre.
  const slices = useMemo(() => {
    const R = 93
    const n = WEDGES.length
    const step = (Math.PI * 2) / n
    return WEDGES.map((color, i) => {
      const a0 = i * step - Math.PI / 2
      const a1 = (i + 1) * step - Math.PI / 2
      const x0 = 100 + Math.cos(a0) * R
      const y0 = 100 + Math.sin(a0) * R
      const x1 = 100 + Math.cos(a1) * R
      const y1 = 100 + Math.sin(a1) * R
      return {
        color,
        d: `M 100 100 L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`,
      }
    })
  }, [])

  const applyFrame = useCallback(() => {
    const g = groupRef.current
    if (g) g.setAttribute('transform', `rotate(${rotation.current} 100 100)`)
    // Under reduced motion the overlay is React-controlled by the held toggle,
    // so the loop must not fight it; it only writes the speed-driven blend when
    // motion is allowed.
    if (reduce) return
    const o = overlayRef.current
    if (o) o.setAttribute('opacity', smoothstep(FUSE_LO, FUSE_HI, Math.abs(omega.current)).toFixed(3))
  }, [reduce])

  const pushReadout = useCallback((force = false) => {
    const now = performance.now()
    if (!force && now - readoutTs.current < 90) return
    readoutTs.current = now
    setRpm(Math.round((Math.abs(omega.current) / 360) * 60))
    setBlend(Math.round(smoothstep(FUSE_LO, FUSE_HI, Math.abs(omega.current)) * 100))
  }, [])

  const stopLoop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  const tick = useCallback(
    (ts: number) => {
      if (lastTs.current === 0) lastTs.current = ts
      let dt = (ts - lastTs.current) / 1000
      lastTs.current = ts
      if (dt > 0.05) dt = 0.05 // never teleport after a backgrounded tab

      omega.current *= Math.exp(-DRAG * dt)
      const shave = COULOMB * dt
      if (Math.abs(omega.current) <= shave) omega.current = 0
      else omega.current -= Math.sign(omega.current) * shave

      rotation.current += omega.current * dt
      applyFrame()
      pushReadout()

      if (Math.abs(omega.current) < STOP) {
        omega.current = 0
        rafRef.current = null
        lastTs.current = 0
        setSpinning(false)
        pushReadout(true)
        applyFrame()
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    },
    [applyFrame, pushReadout],
  )

  const startLoop = useCallback(() => {
    if (rafRef.current != null) return
    lastTs.current = 0
    setSpinning(true)
    rafRef.current = requestAnimationFrame(tick)
  }, [tick])

  const flick = useCallback(() => {
    if (reduce) {
      setRevealBlend((v) => !v)
      return
    }
    const dir = Math.random() < 0.5 ? -1 : 1
    omega.current = dir * (FLICK_MIN + Math.random() * (FLICK_MAX - FLICK_MIN))
    pushReadout(true)
    startLoop()
  }, [reduce, pushReadout, startLoop])

  const angleAt = useCallback((clientX: number, clientY: number): number => {
    const svg = svgRef.current
    if (!svg) return 0
    const r = svg.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI
  }, [])

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      stopLoop()
      omega.current = 0
      lastTs.current = 0
      setSpinning(false)
      dragging.current = true
      pointerId.current = e.pointerId
      ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
      lastAngle.current = angleAt(e.clientX, e.clientY)
      samples.current = [{ t: performance.now(), rot: rotation.current }]
    },
    [stopLoop, angleAt],
  )

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging.current || e.pointerId !== pointerId.current) return
      const a = angleAt(e.clientX, e.clientY)
      rotation.current += angleDelta(a, lastAngle.current)
      lastAngle.current = a
      // While dragging under reduced motion the blend tracks the drag speed too,
      // but there is no coast; applyFrame keeps the overlay honest to |omega|≈0,
      // so dragging shows the wedges turning rather than blending.
      applyFrame()
      const now = performance.now()
      samples.current.push({ t: now, rot: rotation.current })
      while (samples.current.length > 2 && now - samples.current[0].t > 120) {
        samples.current.shift()
      }
    },
    [angleAt, applyFrame],
  )

  const endDrag = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging.current || e.pointerId !== pointerId.current) return
      dragging.current = false
      pointerId.current = null
      ;(e.currentTarget as Element).releasePointerCapture?.(e.pointerId)
      if (reduce) return // no momentum under reduced motion

      const s = samples.current
      if (s.length >= 2) {
        const first = s[0]
        const last = s[s.length - 1]
        const dtSec = (last.t - first.t) / 1000
        if (dtSec > 0) {
          let w = (last.rot - first.rot) / dtSec
          w = Math.max(-MAX_OMEGA, Math.min(MAX_OMEGA, w))
          omega.current = w
          if (Math.abs(w) >= STOP) {
            pushReadout(true)
            startLoop()
          }
        }
      }
      samples.current = []
    },
    [reduce, pushReadout, startLoop],
  )

  useEffect(() => stopLoop, [stopLoop])

  const S = size
  // Under reduced motion the overlay is driven by the held toggle, not the loop.
  const overlayOpacity = reduce ? (revealBlend ? 1 : 0) : 0

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div style={{ width: S, height: S }} className="relative flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox="0 0 200 200"
          width={S}
          height={S}
          role="button"
          tabIndex={0}
          aria-label={
            reduce
              ? 'Newton colour disc. Press to switch between the seven painted wedges and the single grey they blend to, or drag to turn it.'
              : spinning
                ? `Newton colour disc, spinning at ${rpm} rpm, ${blend} percent blended. Press to spin it again, or grab it to stop.`
                : 'Newton colour disc. Press to spin it and watch the colours blend to grey, or drag a point to spin it.'
          }
          aria-describedby={`${id}-live`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              flick()
            }
          }}
          className="cursor-grab touch-none select-none rounded-full outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-[#DCF87C]/70"
          style={{ display: 'block' }}
        >
          <defs>
            <radialGradient id={`${id}-gloss`} cx="38%" cy="30%" r="75%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
              <stop offset="40%" stopColor="rgba(255,255,255,0.05)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>
            <radialGradient id={`${id}-hub`} cx="42%" cy="36%" r="70%">
              <stop offset="0%" stopColor="#e9ffa6" />
              <stop offset="55%" stopColor="#DCF87C" />
              <stop offset="100%" stopColor="#9bc23a" />
            </radialGradient>
            <radialGradient id={`${id}-shade`} cx="50%" cy="50%" r="50%">
              <stop offset="78%" stopColor="rgba(0,0,0,0)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.35)" />
            </radialGradient>
          </defs>

          {/* Dark backing plate so the disc reads as an object with an edge. */}
          <circle cx="100" cy="100" r="96" fill="#0a0a0b" />
          <circle cx="100" cy="100" r="95" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

          {/* The painted face: seven wedges that actually rotate. */}
          <g ref={groupRef} transform="rotate(0 100 100)">
            {slices.map((s, i) => (
              <path key={i} d={s.d} fill={s.color} />
            ))}
            {/* Thin spoke lines on the seams, so slow turning is legible. */}
            {slices.map((_s, i) => {
              const R = 93
              const step = (Math.PI * 2) / slices.length
              const a = i * step - Math.PI / 2
              return (
                <line
                  key={`k${i}`}
                  x1="100"
                  y1="100"
                  x2={(100 + Math.cos(a) * R).toFixed(2)}
                  y2={(100 + Math.sin(a) * R).toFixed(2)}
                  stroke="rgba(0,0,0,0.18)"
                  strokeWidth="0.6"
                />
              )
            })}
          </g>

          {/* The blend overlay: a flat disc of the true average colour. Its
              opacity rises with spin speed, so at speed the whole face becomes
              the single colour the seven wedges make — the trick, drawn. */}
          <circle ref={overlayRef} cx="100" cy="100" r="93" fill={fused} opacity={overlayOpacity} />

          {/* Edge shading + a top-left gloss, so it sits in the light. */}
          <circle cx="100" cy="100" r="93" fill={`url(#${id}-shade)`} />
          <circle cx="100" cy="100" r="93" fill={`url(#${id}-gloss)`} pointerEvents="none" />

          {/* The lime centre bearing — the live heart, and the one mark still
              visible even when the face has fully blended, so you can tell it is
              a disc at speed, not a blank. */}
          <circle cx="100" cy="100" r="15" fill={`url(#${id}-hub)`} />
          <circle cx="100" cy="100" r="15" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
          <circle cx="100" cy="100" r="5" fill="#12140b" />
        </svg>
      </div>

      <div className="mt-8 flex w-full max-w-sm flex-col items-center">
        <div className="flex items-end gap-8">
          <div className="flex flex-col items-center">
            <span
              id={`${id}-live`}
              aria-live="polite"
              className="font-display text-4xl font-semibold tabular-nums leading-none text-[#DCF87C]"
            >
              {reduce ? '—' : rpm}
            </span>
            <span className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-white/40">rpm</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-display text-4xl font-semibold tabular-nums leading-none text-white/85">
              {reduce ? (revealBlend ? '100' : '0') : blend}
            </span>
            <span className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-white/40">blend %</span>
          </div>
          <div className="flex flex-col items-center">
            <span
              className="h-9 w-9 rounded-full ring-1 ring-white/15"
              style={{ backgroundColor: fused }}
              aria-hidden
            />
            <span className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-white/40">blend</span>
          </div>
        </div>

        <button
          type="button"
          onClick={flick}
          className="mt-6 rounded-full border border-white/15 bg-white/[0.04] px-6 py-2 text-sm font-medium text-white/80 transition hover:border-[#DCF87C]/40 hover:text-white"
        >
          {reduce ? (revealBlend ? 'Show the wedges' : 'Show the blend') : 'Spin'}
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-white/35">
          {reduce
            ? 'Motion reduced — the toggle holds the painted wedges or the single grey they average to, no spin.'
            : 'Spin it, or grab a point and throw it. Faster is greyer; catch it to stop.'}
        </p>
      </div>
    </div>
  )
}
