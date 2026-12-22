import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

// Shadowcast — 2D visibility, the thing the shelf had drawn around but never
// drawn. The set has light as atmosphere (the aurora, the orb, the spotlight
// that follows a cursor) and it has geometry you can poke (the packings, the
// linkages, the quadtree), but nothing that treats light as a geometric fact:
// a lamp in a room full of walls can only see what no wall stands in front of,
// and everything behind a wall is, exactly, a shadow. That visible region is a
// polygon — the visibility polygon — and this field computes it honestly,
// every frame, from the light at your cursor.
//
// The method is the classic one (Red Blob Games' write-up is the canonical
// account). A ray toward the middle of a wall tells you nothing new; the only
// angles that matter are the ones that just graze a corner, because that is
// where the visible edge can change. So the light casts a ray at every
// occluder corner, plus one a hair to each side of it — the side rays are the
// trick, they slip just past the corner to land on whatever wall lies beyond,
// which is how a shadow's far edge gets found. Each ray keeps only its nearest
// hit (a parametric ray-segment solve against every wall and the four borders),
// the hits are sorted by angle, and joining them in order is the lit polygon.
// Fill it with a warm falloff under a `lighter` composite and the open floor
// and the near faces of walls brighten while everything in shadow stays dark —
// hard-edged, deterministic shadows, not a blur pretending to be one.
//
// Move the cursor and the shadows swing around their corners in real time;
// leave it and the lamp drifts the room on its own, nosing around the walls it
// can never pass through. The Occluders dial sets how cluttered the room is,
// Rays overlays the cast lines so you can see the corners being grazed, and
// Recast lays out a fresh room. Under reduced motion the lamp is pinned at one
// spot and the single still frame is drawn once — no loop, no drift, no
// pointer. The canvas is decorative and aria-hidden; a live region names it.

interface ShadowcastProps {
  className?: string
}

// Occluder-count band the dial rides. A near-empty room to a cluttered one.
const OCC_MIN = 3
const OCC_MAX = 10
// Device-pixel-ratio cap — enough for crisp shadow edges, not so high it wastes
// fill on a field that is mostly flat colour.
const DPR_CAP = 2
// The angular nudge, in radians, for the two rays cast just off each corner so
// they slip past it to the wall beyond. Tiny, but large enough to clear
// floating-point noise on the corner itself.
const EPS = 0.00022
// Lamp drift speed in CSS px/second when no pointer is guiding it.
const DRIFT_SPEED = 46

// Deterministic PRNG, so a cast lays out the same room every load and the loop
// never touches Math.random or the wall clock.
function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Plain name for how cluttered the room currently is, for the slider readout.
function roomName(n: number): string {
  if (n <= 4) return 'an open room, a few walls'
  if (n <= 6) return 'a room with real cover'
  if (n <= 8) return 'a cluttered room'
  return 'a maze of walls'
}

// A small hand-built ARIA slider, modelled on the family's others: a focusable
// track, arrow keys stepping the value, pointer drag, Home/End.
function CountSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const pct = value * 100

  const setFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current
      if (!track) return
      const rect = track.getBoundingClientRect()
      const frac = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
      onChange(Math.round(frac * 100) / 100)
    },
    [onChange],
  )

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.2 : 1 / (OCC_MAX - OCC_MIN)
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault()
      onChange(Math.max(0, Math.round((value - step) * 100) / 100))
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault()
      onChange(Math.min(1, Math.round((value + step) * 100) / 100))
    } else if (e.key === 'Home') {
      e.preventDefault()
      onChange(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      onChange(1)
    }
  }

  const count = Math.round(OCC_MIN + value * (OCC_MAX - OCC_MIN))

  return (
    <div className="flex items-center justify-between gap-4">
      <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Occluders</span>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="How many walls are in the room"
        aria-valuemin={OCC_MIN}
        aria-valuemax={OCC_MAX}
        aria-valuenow={count}
        aria-valuetext={`${count} walls — ${roomName(count)}`}
        onPointerDown={(e) => {
          ;(e.target as Element).setPointerCapture?.(e.pointerId)
          setFromClientX(e.clientX)
        }}
        onPointerMove={(e) => {
          if (e.buttons === 0) return
          setFromClientX(e.clientX)
        }}
        onKeyDown={onKeyDown}
        className="relative h-8 flex-1 cursor-pointer touch-none select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/50"
      >
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/10" />
        <span
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#DCF87C]/70"
          style={{ width: `${pct}%` }}
        />
        <span
          aria-hidden
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#DCF87C] bg-black shadow-[0_0_0_4px_rgba(220,248,124,0.12)]"
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function Toggle({
  label,
  checked,
  onToggle,
  description,
}: {
  label: string
  checked: boolean
  onToggle: () => void
  description: string
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={description}
        onClick={onToggle}
        className={`relative h-7 w-12 rounded-full border transition-colors ${
          checked ? 'border-[#DCF87C]/60 bg-[#DCF87C]/20' : 'border-white/15 bg-white/[0.04]'
        }`}
      >
        <span
          aria-hidden
          className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all ${
            checked ? 'left-[calc(100%-1.375rem)] bg-[#DCF87C]' : 'left-0.5 bg-white/50'
          }`}
        />
      </button>
    </div>
  )
}

// A wall, stored in normalised [0,1] coordinates so a resize re-lays the same
// room at the new size instead of reshuffling it.
type Poly = Array<{ x: number; y: number }>

export function Shadowcast({ className = '' }: ShadowcastProps) {
  const reduce = useReducedMotion()
  const id = useId()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Slider 0..1 maps onto the occluder-count band (bigger = more walls).
  const [density, setDensity] = useState(0.45)
  const [showRays, setShowRays] = useState(false)
  const [drift, setDrift] = useState(true)
  // A monotonically increasing token so Recast re-lays the room even when
  // nothing else changed.
  const [cast, setCast] = useState(0)

  const count = Math.round(OCC_MIN + density * (OCC_MAX - OCC_MIN))
  const name = roomName(count)

  // Live control values the loop reads, kept in refs so the animation effect
  // does not restart on every control tick.
  const densityRef = useRef(density)
  densityRef.current = density
  const showRaysRef = useRef(showRays)
  showRaysRef.current = showRays
  const driftRef = useRef(drift)
  driftRef.current = drift

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(DPR_CAP, window.devicePixelRatio || 1)
    let W = 0
    let H = 0
    let raf = 0

    // The room, in normalised coords, and the pixel-space segment list derived
    // from it plus the four borders. Rebuilt on seed() and on resize().
    let polys: Poly[] = []
    // Flat segment arrays (device px): one entry per edge.
    let sx1: number[] = []
    let sy1: number[] = []
    let sx2: number[] = []
    let sy2: number[] = []
    // Every unique corner the rays must graze (device px).
    let vx: number[] = []
    let vy: number[] = []
    let curCount = -1

    // The lamp: a position in device px plus a drift velocity. `guided` is true
    // while the pointer is steering it.
    const lamp = { x: 0, y: 0, vx: 0, vy: 0, guided: false, has: false }

    // --- geometry helpers -------------------------------------------------

    // Is point (x,y) inside polygon P (pixel coords)? Standard crossing test.
    function inside(P: Poly, x: number, y: number, sx: number, sy: number) {
      let hit = false
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const xi = P[i].x * sx
        const yi = P[i].y * sy
        const xj = P[j].x * sx
        const yj = P[j].y * sy
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
      }
      return hit
    }

    // Push the lamp out of any wall it has wandered into, to the nearest edge
    // point plus a small outward offset, so the light is never trapped inside a
    // solid (which would read as pure darkness).
    function pushOut() {
      for (const P of polys) {
        if (!inside(P, lamp.x, lamp.y, W, H)) continue
        let bestD = Infinity
        let bx = lamp.x
        let by = lamp.y
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const ax = P[j].x * W
          const ay = P[j].y * H
          const bx2 = P[i].x * W
          const by2 = P[i].y * H
          const dx = bx2 - ax
          const dy = by2 - ay
          const len2 = dx * dx + dy * dy || 1
          let t = ((lamp.x - ax) * dx + (lamp.y - ay) * dy) / len2
          t = Math.max(0, Math.min(1, t))
          const qx = ax + t * dx
          const qy = ay + t * dy
          const d = (qx - lamp.x) ** 2 + (qy - lamp.y) ** 2
          if (d < bestD) {
            bestD = d
            bx = qx
            by = qy
          }
        }
        // Centroid → nearest-edge direction is the outward normal.
        let cx = 0
        let cy = 0
        for (const p of P) {
          cx += p.x * W
          cy += p.y * H
        }
        cx /= P.length
        cy /= P.length
        let ox = bx - cx
        let oy = by - cy
        const ol = Math.hypot(ox, oy) || 1
        ox /= ol
        oy /= ol
        lamp.x = bx + ox * 6 * dpr
        lamp.y = by + oy * 6 * dpr
        // Bounce the drift so it does not keep ploughing into the wall.
        const spd = Math.hypot(lamp.vx, lamp.vy) || DRIFT_SPEED * dpr
        lamp.vx = ox * spd
        lamp.vy = oy * spd
      }
    }

    // --- room generation --------------------------------------------------

    // Lay out `n` convex walls in normalised space with a seeded RNG. Rejection
    // sampling keeps their centres apart and clear of the middle, where the lamp
    // begins, so the opening frame always reads as a room with cover, not a
    // blockade. Each wall is a star-shaped (hence simple, non-self-crossing)
    // polygon of 3–6 corners around its centre.
    function buildRoom(n: number, seed: number) {
      const rng = mulberry32((seed * 0x9e3779b1) >>> 0)
      const out: Poly[] = []
      const centres: Array<{ x: number; y: number }> = []
      let guard = n * 40
      while (out.length < n && guard-- > 0) {
        const cx = 0.1 + rng() * 0.8
        const cy = 0.12 + rng() * 0.76
        // Keep the very centre (lamp start) clear.
        if (Math.hypot(cx - 0.5, cy - 0.5) < 0.17) continue
        // Keep walls from piling onto each other.
        let ok = true
        for (const c of centres) {
          if (Math.hypot(cx - c.x, cy - c.y) < 0.2) {
            ok = false
            break
          }
        }
        if (!ok) continue
        centres.push({ x: cx, y: cy })
        const corners = 3 + ((rng() * 4) | 0) // 3..6
        const baseR = 0.05 + rng() * 0.07
        const aspect = 0.6 + rng() * 0.8
        const rot = rng() * Math.PI * 2
        const P: Poly = []
        for (let k = 0; k < corners; k++) {
          const a = rot + (k / corners) * Math.PI * 2 + (rng() - 0.5) * 0.5
          const rr = baseR * (0.7 + rng() * 0.6)
          let x = cx + Math.cos(a) * rr
          let y = cy + Math.sin(a) * rr * aspect
          x = Math.max(0.03, Math.min(0.97, x))
          y = Math.max(0.04, Math.min(0.96, y))
          P.push({ x, y })
        }
        out.push(P)
      }
      return out
    }

    // Derive the pixel-space segment list and corner list from the normalised
    // room plus the four border edges. A border inset by half a pixel keeps the
    // enclosing rays landing just inside the canvas, never on its very edge.
    function rebuildSegments() {
      sx1 = []
      sy1 = []
      sx2 = []
      sy2 = []
      vx = []
      vy = []
      const m = 0.5
      const addSeg = (x1: number, y1: number, x2: number, y2: number) => {
        sx1.push(x1)
        sy1.push(y1)
        sx2.push(x2)
        sy2.push(y2)
      }
      // Borders.
      addSeg(m, m, W - m, m)
      addSeg(W - m, m, W - m, H - m)
      addSeg(W - m, H - m, m, H - m)
      addSeg(m, H - m, m, m)
      vx.push(m, W - m, W - m, m)
      vy.push(m, m, H - m, H - m)
      // Walls.
      for (const P of polys) {
        for (let i = 0; i < P.length; i++) {
          const a = P[i]
          const b = P[(i + 1) % P.length]
          const ax = a.x * W
          const ay = a.y * H
          const bx = b.x * W
          const by = b.y * H
          addSeg(ax, ay, bx, by)
          vx.push(ax)
          vy.push(ay)
        }
      }
    }

    // Lay out a fresh room for the current occluder count.
    function seed() {
      curCount = Math.round(OCC_MIN + densityRef.current * (OCC_MAX - OCC_MIN))
      polys = buildRoom(curCount, 0x51 + cast * 0x1000193 + curCount)
      rebuildSegments()
    }

    // --- the visibility solve --------------------------------------------

    // Nearest hit of the ray from the lamp in direction (dx,dy) against every
    // segment. Writes the hit into `hit` and returns true, or returns false if
    // the ray somehow escapes (the borders make that near-impossible).
    const hit = { x: 0, y: 0 }
    function castRay(ox: number, oy: number, dx: number, dy: number) {
      let bestT = Infinity
      const n = sx1.length
      for (let i = 0; i < n; i++) {
        const ax = sx1[i]
        const ay = sy1[i]
        const sxv = sx2[i] - ax
        const syv = sy2[i] - ay
        const denom = dx * syv - dy * sxv
        if (denom === 0) continue // parallel
        const rax = ax - ox
        const ray = ay - oy
        const t = (rax * syv - ray * sxv) / denom // distance along the ray
        if (t <= 0 || t >= bestT) continue
        const u = (rax * dy - ray * dx) / denom // position along the segment
        if (u < 0 || u > 1) continue
        bestT = t
      }
      if (bestT === Infinity) return false
      hit.x = ox + dx * bestT
      hit.y = oy + dy * bestT
      return true
    }

    // Build the visibility polygon: three rays per corner (at the corner and a
    // hair to each side), nearest hit kept, results sorted by angle.
    let pax = new Float64Array(0)
    let pay = new Float64Array(0)
    let pord: number[] = []
    function visibility(ox: number, oy: number) {
      const need = vx.length * 3
      if (pax.length < need) {
        pax = new Float64Array(need)
        pay = new Float64Array(need)
      }
      let m = 0
      for (let i = 0; i < vx.length; i++) {
        const base = Math.atan2(vy[i] - oy, vx[i] - ox)
        for (let s = -1; s <= 1; s++) {
          const a = base + s * EPS
          if (castRay(ox, oy, Math.cos(a), Math.sin(a))) {
            pax[m] = hit.x
            pay[m] = hit.y
            m++
          }
        }
      }
      pord = []
      for (let i = 0; i < m; i++) pord.push(i)
      pord.sort((i, j) => Math.atan2(pay[i] - oy, pax[i] - ox) - Math.atan2(pay[j] - oy, pax[j] - ox))
      return m
    }

    // --- paint ------------------------------------------------------------

    function paint(ox: number, oy: number) {
      const c = ctx!
      // Dark floor.
      c.clearRect(0, 0, W, H)
      c.fillStyle = '#060607'
      c.fillRect(0, 0, W, H)

      // Walls, as solids with a faint edge, so their silhouettes read even in
      // shadow. Drawn before the light so the lit pass can brighten their faces.
      c.lineWidth = Math.max(1, dpr)
      for (const P of polys) {
        c.beginPath()
        c.moveTo(P[0].x * W, P[0].y * H)
        for (let i = 1; i < P.length; i++) c.lineTo(P[i].x * W, P[i].y * H)
        c.closePath()
        c.fillStyle = '#101013'
        c.fill()
        c.strokeStyle = 'rgba(255,255,255,0.10)'
        c.stroke()
      }

      // The visibility polygon, filled with a warm falloff under `lighter` so it
      // adds light to the floor and the near faces of walls, leaving shadow dark.
      const m = visibility(ox, oy)
      if (m >= 3) {
        c.save()
        c.beginPath()
        const first = pord[0]
        c.moveTo(pax[first], pay[first])
        for (let i = 1; i < pord.length; i++) c.lineTo(pax[pord[i]], pay[pord[i]])
        c.closePath()
        c.clip()
        c.globalCompositeOperation = 'lighter'
        const reach = Math.hypot(W, H) * 0.62
        const g = c.createRadialGradient(ox, oy, 0, ox, oy, reach)
        g.addColorStop(0, 'rgba(226,248,150,0.95)')
        g.addColorStop(0.12, 'rgba(206,240,128,0.62)')
        g.addColorStop(0.4, 'rgba(150,196,120,0.22)')
        g.addColorStop(1, 'rgba(60,110,90,0)')
        c.fillStyle = g
        c.fillRect(0, 0, W, H)
        c.restore()
      }

      // Optional overlay of the cast rays, so the grazed corners are visible.
      if (showRaysRef.current && m >= 1) {
        c.save()
        c.globalCompositeOperation = 'lighter'
        c.strokeStyle = 'rgba(220,248,124,0.09)'
        c.lineWidth = Math.max(1, dpr * 0.75)
        c.beginPath()
        for (let i = 0; i < pord.length; i++) {
          c.moveTo(ox, oy)
          c.lineTo(pax[pord[i]], pay[pord[i]])
        }
        c.stroke()
        c.restore()
      }

      // The lamp itself: a bright core with a soft bloom.
      c.save()
      c.globalCompositeOperation = 'lighter'
      const bloom = c.createRadialGradient(ox, oy, 0, ox, oy, 26 * dpr)
      bloom.addColorStop(0, 'rgba(236,252,180,0.9)')
      bloom.addColorStop(1, 'rgba(236,252,180,0)')
      c.fillStyle = bloom
      c.beginPath()
      c.arc(ox, oy, 26 * dpr, 0, Math.PI * 2)
      c.fill()
      c.restore()
      c.fillStyle = 'rgba(245,253,210,0.95)'
      c.beginPath()
      c.arc(ox, oy, Math.max(2, 2.4 * dpr), 0, Math.PI * 2)
      c.fill()
    }

    // --- resize / pointer -------------------------------------------------

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      const w = Math.max(1, Math.round(rect.width * dpr))
      const h = Math.max(1, Math.round(rect.height * dpr))
      if (w === W && h === H && polys.length) return false
      const firstLayout = W === 0
      W = w
      H = h
      canvas!.width = W
      canvas!.height = H
      if (!polys.length || curCount < 0) seed()
      else rebuildSegments()
      if (firstLayout || !lamp.has) {
        lamp.x = W * 0.42
        lamp.y = H * 0.4
        const a = Math.PI * 0.2
        lamp.vx = Math.cos(a) * DRIFT_SPEED * dpr
        lamp.vy = Math.sin(a) * DRIFT_SPEED * dpr
        lamp.has = true
      }
      return true
    }

    function onMove(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      lamp.x = (e.clientX - rect.left) * dpr
      lamp.y = (e.clientY - rect.top) * dpr
      lamp.guided = true
      lamp.has = true
    }
    function onLeave() {
      lamp.guided = false
    }

    resize()

    if (reduce) {
      // One still frame with the lamp pinned at a pleasing spot — no loop, no
      // drift, no pointer.
      const render = () => {
        lamp.x = W * 0.38
        lamp.y = H * 0.36
        pushOut()
        paint(lamp.x, lamp.y)
      }
      render()
      const ro = new ResizeObserver(() => {
        if (resize()) render()
      })
      ro.observe(canvas)
      return () => ro.disconnect()
    }

    let last = performance.now()
    function tick(now: number) {
      // Floor the delta at 0 (time never runs backward here) and cap it so a
      // tab-away cannot fling the drifting lamp across the room in one frame.
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now

      // A real change to the occluder dial re-lays the room, like a Recast.
      const wantCount = Math.round(OCC_MIN + densityRef.current * (OCC_MAX - OCC_MIN))
      if (wantCount !== curCount) seed()

      if (!lamp.guided && driftRef.current) {
        lamp.x += lamp.vx * dt
        lamp.y += lamp.vy * dt
        const pad = 10 * dpr
        if (lamp.x < pad) {
          lamp.x = pad
          lamp.vx = Math.abs(lamp.vx)
        } else if (lamp.x > W - pad) {
          lamp.x = W - pad
          lamp.vx = -Math.abs(lamp.vx)
        }
        if (lamp.y < pad) {
          lamp.y = pad
          lamp.vy = Math.abs(lamp.vy)
        } else if (lamp.y > H - pad) {
          lamp.y = H - pad
          lamp.vy = -Math.abs(lamp.vy)
        }
      }
      pushOut()
      paint(lamp.x, lamp.y)
      raf = requestAnimationFrame(tick)
    }

    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('pointercancel', onLeave)
    const ro = new ResizeObserver(() => {
      resize()
    })
    ro.observe(canvas)
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('pointercancel', onLeave)
      ro.disconnect()
    }
    // densityRef/showRaysRef/driftRef carry live control values into the loop so
    // the effect never restarts on a control tick; `cast` restarts it to relay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, cast])

  return (
    <div className={`flex flex-col items-center gap-7 ${className}`}>
      <div className="relative w-full overflow-hidden rounded-3xl border border-white/10 bg-[#040404] shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9),inset_0_0_60px_rgba(0,0,0,0.6)]">
        <canvas ref={canvasRef} aria-hidden className="block h-[300px] w-full touch-none sm:h-[380px]" />
      </div>

      {/* Controls — real, labelled, keyboard-drivable. */}
      <div className="w-full max-w-[520px] space-y-4 rounded-3xl border border-white/10 bg-white/[0.02] p-5">
        <CountSlider value={density} onChange={setDensity} />
        <Toggle
          label="Rays"
          checked={showRays}
          onToggle={() => setShowRays((v) => !v)}
          description="Overlay the rays the lamp casts at each corner, so you can see the visibility being solved"
        />
        <Toggle
          label="Drift"
          checked={drift}
          onToggle={() => setDrift((v) => !v)}
          description="Let the lamp wander the room on its own when the pointer is not guiding it"
        />
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="max-w-[16rem] text-xs leading-snug text-white/40">
            Now <span className="text-white/70">{name}</span>. Move the cursor to carry the light.
          </span>
          <button
            type="button"
            onClick={() => setCast((c) => c + 1)}
            aria-describedby={id}
            className="group flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.03] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 transition-colors hover:border-[#DCF87C]/50 hover:text-white"
          >
            <span
              aria-hidden
              className="grid h-4 w-4 place-items-center text-white/60 transition-colors group-hover:text-[#DCF87C]"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M13 8a5 5 0 1 1-1.46-3.54" />
                <path d="M13 2v3h-3" />
              </svg>
            </span>
            Recast
          </button>
        </div>
      </div>
      <span id={id} aria-live="polite" className="sr-only">
        {reduce
          ? `Two-dimensional visibility: a lamp in a room of walls, with the visible region — everything no wall stands in front of — computed as a polygon by casting a ray at every corner. Drawn once as a single still frame at ${name}. Change the occluder count to study a different room.`
          : `Two-dimensional visibility, hard shadows cast in real time. A lamp casts a ray at every wall corner plus one a hair to each side; each ray keeps its nearest hit, and joining the hits by angle gives the lit polygon, so everything behind a wall stays in shadow. Move the cursor to carry the light and watch the shadows swing; leave it and the lamp drifts the room on its own. Turn Rays on to see the cast lines, set the occluder count, and Recast for a fresh room. Currently ${name}.`}
      </span>
    </div>
  )
}
