import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

// A roller-chain drive, rebuilt as a working mechanism rather than a drawing of
// one. Turn the big driver sprocket and the chain carries the turn across the
// gap to the small cog, which answers faster — the whole point of the thing.
//
// Where the rigid-mechanism corner beside it transforms rotation into something
// else (the four-bar into a curve, the Peaucellier into a straight line, the
// Geneva into steps), the chain drive does the plainer, older job: it carries
// rotation across a distance and trades torque for speed on the way. A bicycle,
// a camshaft, a motorcycle's final drive — all this mechanism. The honest parts
// are two. First, the chain runs at one constant linear speed everywhere on the
// loop, so a single tagged link travels the whole circuit at a steady pace
// while the two sprockets spin at different rates — watch it and the ratio is
// visible, not asserted. Second, the geometry is exact, not sketched: each
// sprocket's pitch radius is the chain pitch over 2·sin(pi/N) for its tooth
// count N, the chain's two straight runs are the true external tangents between
// those two pitch circles, and the wrap on each sprocket is the real arc left
// between the tangent points — the small cog wrapped less than halfway, the big
// one more than half, exactly as a real open chain sits.
//
// The single piece of state is the chain displacement s (how far the chain has
// travelled along its loop). Both sprocket angles are derived from it by s/r,
// so a roller seated on a sprocket cannot drift off its tooth: the two are tied
// to the same number. The driver and driven angles can never disagree, because
// neither is stored — only the chain is.

const TAU = Math.PI * 2
const toDeg = (r: number) => (r * 180) / Math.PI

// Fixed frame (SVG user units). Both sprocket centres sit on the horizontal
// axis; the driver is on the left, the driven cog on the right.
const C1 = { x: 150, y: 152 } // driver centre (big)
const C2 = { x: 330, y: 152 } // driven centre (the swappable cog)
const D = C2.x - C1.x // centre distance
const N1 = 18 // driver teeth — fixed; the cog is what changes the ratio
const PITCH = 18 // chain pitch (one link), shared by both sprockets

interface Pt {
  x: number
  y: number
}

interface Geom {
  n2: number
  r1: number
  r2: number
  rollerR: number
  pocketR: number
  band: number // chain band stroke width
  // the four chain contact points
  p1t: Pt
  p2t: Pt
  p1b: Pt
  p2b: Pt
  base: number // half-angle that sets both wrap arcs
  topLen: number // length of each straight run (top and bottom are equal)
  arc2: number // wrap arc length on the driven cog
  arc1: number // wrap arc length on the driver
  L: number // total loop length
  rollers: number // number of links on the loop
  pr: number // actual link pitch after closing the loop
  path: string // the chain band as an SVG path
}

// Radius of the pitch circle for a sprocket of n teeth and the shared pitch:
// the chord between adjacent teeth is exactly the chain pitch.
const pitchRadius = (n: number) => PITCH / (2 * Math.sin(Math.PI / n))

// Build the whole loop from one choice, the cog tooth count. Everything — the
// radii, the tangent runs, the wrap arcs, the number of links — follows from it
// and the fixed driver, so each cog is true geometry and not a second drawing.
function geom(n2: number): Geom {
  const r1 = pitchRadius(N1)
  const r2 = pitchRadius(n2)
  // External-tangent normal: the unit direction from each centre to its contact
  // point is shared, and (C2 - C1)·n = r1 - r2 ⇒ cos(base) = (r1 - r2)/D.
  const base = Math.acos((r1 - r2) / D)
  const nt = { x: Math.cos(base), y: -Math.sin(base) } // top normal (points up in SVG)
  const nb = { x: Math.cos(base), y: Math.sin(base) } // bottom normal
  const p1t = { x: C1.x + r1 * nt.x, y: C1.y + r1 * nt.y }
  const p2t = { x: C2.x + r2 * nt.x, y: C2.y + r2 * nt.y }
  const p1b = { x: C1.x + r1 * nb.x, y: C1.y + r1 * nb.y }
  const p2b = { x: C2.x + r2 * nb.x, y: C2.y + r2 * nb.y }

  const topLen = Math.hypot(p2t.x - p1t.x, p2t.y - p1t.y)
  const arc2 = r2 * (2 * base) // driven wrap (the outer arc, through the far side)
  const arc1 = r1 * (TAU - 2 * base) // driver wrap (the major arc)
  const L = 2 * topLen + arc2 + arc1
  const rollers = Math.max(10, Math.round(L / PITCH))
  const pr = L / rollers // close the loop exactly across a whole number of links

  const rollerR = PITCH * 0.3
  const pocketR = PITCH * 0.4
  const band = rollerR * 1.7

  // The chain band as a path: top run, wrap the driven cog (short arc, through
  // its right side), bottom run, wrap the driver (major arc, through its left).
  const large2 = 2 * base > Math.PI ? 1 : 0
  const large1 = TAU - 2 * base > Math.PI ? 1 : 0
  const f = (p: Pt) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`
  const path =
    `M ${f(p1t)} L ${f(p2t)} ` +
    `A ${r2.toFixed(2)} ${r2.toFixed(2)} 0 ${large2} 1 ${f(p2b)} ` +
    `L ${f(p1b)} ` +
    `A ${r1.toFixed(2)} ${r1.toFixed(2)} 0 ${large1} 1 ${f(p1t)} Z`

  return { n2, r1, r2, rollerR, pocketR, band, p1t, p2t, p1b, p2b, base, topLen, arc2, arc1, L, rollers, pr, path }
}

// A point at arc-length s around the loop (s wraps). The loop is traversed in
// the chain's travel direction: top run left→right, down the driven cog's far
// side, bottom run right→left, up the driver's far side.
function pointAt(sIn: number, g: Geom): Pt {
  let s = ((sIn % g.L) + g.L) % g.L
  if (s < g.topLen) {
    const t = s / g.topLen
    return { x: g.p1t.x + (g.p2t.x - g.p1t.x) * t, y: g.p1t.y + (g.p2t.y - g.p1t.y) * t }
  }
  s -= g.topLen
  if (s < g.arc2) {
    const a = -g.base + (s / g.r2) // from top contact (-base) sweeping forward
    return { x: C2.x + g.r2 * Math.cos(a), y: C2.y + g.r2 * Math.sin(a) }
  }
  s -= g.arc2
  if (s < g.topLen) {
    const t = s / g.topLen
    return { x: g.p2b.x + (g.p1b.x - g.p2b.x) * t, y: g.p2b.y + (g.p1b.y - g.p2b.y) * t }
  }
  s -= g.topLen
  const a = g.base + (s / g.r1) // from bottom contact (+base) sweeping forward
  return { x: C1.x + g.r1 * Math.cos(a), y: C1.y + g.r1 * Math.sin(a) }
}

export function ChainDrive({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion()
  const labelId = useId()
  const maskId = useId()

  const [cog, setCog] = useState(11)
  const g = useMemo(() => geom(cog), [cog])

  // The one piece of state: chain displacement along the loop, unbounded so
  // drag and run cross the seam with no snap.
  const [s, setS] = useState(0)
  const [running, setRunning] = useState(false)

  const svgRef = useRef<SVGSVGElement | null>(null)
  const dragging = useRef(false)
  const lastAngle = useRef(0)
  const rafRef = useRef<number | null>(null)
  const lastT = useRef(0)

  // Sprocket angles are derived, never stored: both come straight from s.
  const phi1 = s / g.r1
  const phi2 = s / g.r2

  useEffect(() => {
    if (!running || reduce) return
    const tick = (t: number) => {
      if (!lastT.current) lastT.current = t
      const dt = Math.min(0.05, (t - lastT.current) / 1000)
      lastT.current = t
      // One driver revolution every five seconds: ds = r1 · dphi.
      setS((v) => v + g.r1 * (TAU / 5) * dt)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      lastT.current = 0
    }
  }, [running, reduce, g.r1])

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const angleAround = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    if (!svg) return lastAngle.current
    const rect = svg.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * 460
    const y = ((clientY - rect.top) / rect.height) * 300
    return Math.atan2(y - C1.y, x - C1.x)
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button != null && e.button !== 0) return
    setRunning(false)
    dragging.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    lastAngle.current = angleAround(e.clientX, e.clientY)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return
    const a = angleAround(e.clientX, e.clientY)
    let d = a - lastAngle.current
    while (d > Math.PI) d -= TAU
    while (d < -Math.PI) d += TAU
    lastAngle.current = a
    setS((v) => v + g.r1 * d) // 1:1 with the driver: drag it like a crank
  }
  const endDrag = (e: React.PointerEvent) => {
    if (!dragging.current) return
    dragging.current = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* already released */
    }
  }

  const step = useCallback((links: number) => {
    setRunning(false)
    setS((v) => v + links * g.pr)
  }, [g.pr])

  const onKeyDown = (e: React.KeyboardEvent) => {
    let handled = true
    const links = e.shiftKey ? 5 : 1
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') step(-links)
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') step(links)
    else if (e.key === 'Home') {
      setRunning(false)
      setS(0)
    } else if (e.key === ' ' || e.key === 'Enter') toggleRun()
    else handled = false
    if (handled) e.preventDefault()
  }

  const toggleRun = useCallback(() => {
    if (reduce) {
      setS((v) => v + g.pr) // no sweep under reduced motion: advance one link
      return
    }
    setRunning((r) => !r)
  }, [reduce, g.pr])

  const changeCog = (n: number) => {
    setRunning(false)
    setCog(n)
    setS(0)
  }

  // Readouts. The honest drive ratio of a chain is the tooth ratio: the driver's
  // teeth over the cog's. The driver angle is shown folded to a single turn.
  const ratio = N1 / cog
  const driverDeg = ((toDeg(phi1) % 360) + 360) % 360

  // Tooth pockets: N semicircular bites at the pitch circle, between the teeth.
  const pockets1 = Array.from({ length: N1 }, (_, k) => ((k * TAU) / N1))
  const pockets2 = Array.from({ length: cog }, (_, k) => ((k * TAU) / cog))

  // The chain itself: a roller every link around the loop, the first one tagged
  // lime so the eye can follow the chain's single, constant speed.
  const rollers = Array.from({ length: g.rollers }, (_, i) => {
    const p = pointAt(s + i * g.pr, g)
    return { i, x: p.x, y: p.y }
  })

  return (
    <div className={`flex w-full max-w-2xl flex-col items-center ${className}`}>
      <div
        role="slider"
        tabIndex={0}
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(driverDeg)}
        aria-valuetext={`Driver ${Math.round(driverDeg)} degrees, ${N1} teeth driving ${cog}, ratio ${ratio.toFixed(2)} to one`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        className="w-full touch-none select-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/70"
        style={{ cursor: dragging.current ? 'grabbing' : 'grab' }}
      >
        <span id={labelId} className="sr-only">
          Roller chain drive. Drag the sprockets to turn the chain, arrow keys advance it one link, Shift five, Space runs
          or stops it, Home returns it to the start. Swap the cog to change the drive ratio.
        </span>
        <svg
          ref={svgRef}
          viewBox="0 0 460 300"
          className="h-auto w-full drop-shadow-[0_18px_44px_rgba(0,0,0,0.5)]"
          aria-hidden
        >
          <defs>
            <radialGradient id={`${maskId}-metal`} cx="0.4" cy="0.32" r="0.9">
              <stop offset="0" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="1" stopColor="rgba(255,255,255,0.05)" />
            </radialGradient>
            <radialGradient id={`${maskId}-roller`} cx="0.38" cy="0.32" r="0.75">
              <stop offset="0" stopColor="rgba(255,255,255,0.9)" />
              <stop offset="1" stopColor="rgba(190,205,170,0.5)" />
            </radialGradient>
            <radialGradient id={`${maskId}-tag`} cx="0.38" cy="0.32" r="0.75">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="0.55" stopColor="#DCF87C" />
              <stop offset="1" stopColor="#c2e85a" />
            </radialGradient>
            {/* Driver silhouette: a disc minus the roller pockets around its rim. */}
            <mask id={`${maskId}-m1`} maskUnits="userSpaceOnUse">
              <circle cx={C1.x} cy={C1.y} r={g.r1 + PITCH * 0.34} fill="#fff" />
              {pockets1.map((a, k) => (
                <circle
                  key={k}
                  cx={C1.x + g.r1 * Math.cos(a)}
                  cy={C1.y + g.r1 * Math.sin(a)}
                  r={g.pocketR}
                  fill="#000"
                />
              ))}
            </mask>
            <mask id={`${maskId}-m2`} maskUnits="userSpaceOnUse">
              <circle cx={C2.x} cy={C2.y} r={g.r2 + PITCH * 0.34} fill="#fff" />
              {pockets2.map((a, k) => (
                <circle
                  key={k}
                  cx={C2.x + g.r2 * Math.cos(a)}
                  cy={C2.y + g.r2 * Math.sin(a)}
                  r={g.pocketR}
                  fill="#000"
                />
              ))}
            </mask>
          </defs>

          {/* The chain band runs behind the sprocket bodies so the rollers seat
              into the pockets rather than floating over the teeth. */}
          <path
            d={g.path}
            fill="none"
            stroke="rgba(255,255,255,0.10)"
            strokeWidth={g.band}
            strokeLinejoin="round"
          />
          <path
            d={g.path}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth={g.band - 5}
            strokeLinejoin="round"
          />

          {/* --- Driver sprocket (big), rotated by the derived angle --- */}
          <g transform={`rotate(${toDeg(phi1).toFixed(2)} ${C1.x} ${C1.y})`}>
            <circle
              cx={C1.x}
              cy={C1.y}
              r={g.r1 + PITCH * 0.34}
              fill={`url(#${maskId}-metal)`}
              mask={`url(#${maskId}-m1)`}
            />
            <circle cx={C1.x} cy={C1.y} r={g.r1 * 0.46} fill="#12140f" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
            {/* a single spoke marks the driver's own rotation */}
            <rect
              x={C1.x - 3}
              y={C1.y - g.r1 * 0.44}
              width="6"
              height={g.r1 * 0.88}
              rx="3"
              fill="rgba(255,255,255,0.14)"
            />
            <circle cx={C1.x} cy={C1.y} r="5" fill="rgba(255,255,255,0.5)" />
          </g>

          {/* --- Driven cog (small) --- */}
          <g transform={`rotate(${toDeg(phi2).toFixed(2)} ${C2.x} ${C2.y})`}>
            <circle
              cx={C2.x}
              cy={C2.y}
              r={g.r2 + PITCH * 0.34}
              fill={`url(#${maskId}-metal)`}
              mask={`url(#${maskId}-m2)`}
            />
            <circle cx={C2.x} cy={C2.y} r={g.r2 * 0.44} fill="#12140f" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
            <rect
              x={C2.x - 2.5}
              y={C2.y - g.r2 * 0.42}
              width="5"
              height={g.r2 * 0.84}
              rx="2.5"
              fill="rgba(255,255,255,0.14)"
            />
            <circle cx={C2.x} cy={C2.y} r="4" fill="rgba(255,255,255,0.5)" />
          </g>

          {/* --- The rollers: one per link, the first tagged lime --- */}
          {rollers.map((r) =>
            r.i === 0 ? (
              <circle key="tag" cx={r.x} cy={r.y} r={g.rollerR + 1.2} fill={`url(#${maskId}-tag)`} stroke="rgba(0,0,0,0.4)" strokeWidth="0.8" />
            ) : (
              <circle
                key={r.i}
                cx={r.x}
                cy={r.y}
                r={g.rollerR}
                fill={`url(#${maskId}-roller)`}
                stroke="rgba(0,0,0,0.35)"
                strokeWidth="0.7"
              />
            ),
          )}
        </svg>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <div className="rounded-lg border border-[#DCF87C]/40 bg-[#DCF87C]/10 px-4 py-2 text-center font-mono text-lg tabular-nums text-[#DCF87C]">
          {ratio.toFixed(2)}
          <span className="ml-2 text-[11px] font-semibold uppercase tracking-wider text-[#DCF87C]/70">ratio</span>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-center font-mono text-sm tabular-nums text-white/70">
          {N1}
          <span className="mx-1.5 text-white/30">:</span>
          {cog}
          <span className="ml-2 text-[11px] uppercase tracking-wider text-white/40">teeth</span>
        </div>
        <button
          type="button"
          onClick={toggleRun}
          className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white/70 transition-colors hover:border-white/20 hover:text-white"
        >
          {reduce ? 'Advance a link' : running ? 'Stop' : 'Run'}
        </button>
        <div className="flex overflow-hidden rounded-lg border border-white/10">
          {[11, 14, 18].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => changeCog(n)}
              aria-pressed={cog === n}
              className={`px-3 py-2 text-sm transition-colors ${
                cog === n ? 'bg-[#DCF87C]/15 text-[#DCF87C]' : 'bg-white/[0.03] text-white/60 hover:text-white'
              }`}
            >
              {n}t cog
            </button>
          ))}
        </div>
      </div>

      <span aria-live="polite" className="sr-only">
        {`Driver at ${Math.round(driverDeg)} degrees, ${N1} teeth driving a ${cog}-tooth cog, ratio ${ratio.toFixed(2)} to one`}
      </span>
    </div>
  )
}
