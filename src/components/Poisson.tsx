import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

// Poisson — blue-noise sampling by Bridson's algorithm, the point-distribution
// the shelf was still missing. Everywhere else a point is placed by one of two
// extremes: pure chance (the random scatters, where dots clump and leave holes
// because independence has no memory of its neighbours) or a rigid lattice (the
// Phyllotaxis spiral, the Percolation grid, perfectly even but obviously
// regular). Blue noise is the thing in between, and the thing most of nature
// and most good rendering actually wants: points that are as evenly spread as
// possible while staying genuinely random — no two closer than a minimum
// distance r, yet no grid you can read off. It is how a retina spaces its
// cones, how stippling and dithering hide their seams, how a renderer samples
// without the aliasing a regular grid would ring with.
//
// The trick that makes it cheap is Robert Bridson's (2007). A background grid
// of cells sized r/√2 can hold at most one sample each, so "is anything within
// r of here?" only ever checks a 5×5 block of cells, not every point placed.
// Start from one seed on an active list; each step takes a random active point
// and throws k candidates into the annulus between r and 2r around it; the
// first candidate that lands clear of every neighbour is kept and itself goes
// active; if all k fail, that point is spent and leaves the list. When the list
// empties the plane is tiled as densely as the minimum distance allows — a
// maximal blue-noise set — and it is provably O(n). This field grows that set a
// few dozen steps a frame so you watch the even front spread outward and flood
// the space, newest points glowing lime at the growing edge and cooling to teal
// as they settle. The Spacing dial sets r: tight for a fine even dust, loose
// for a sparse constellation. With Discs on, every point is drawn as a circle
// just under r/2 across, so the circles crowd right up to one another and never
// overlap — the minimum-distance rule made visible as a packing. Drag across
// the field to sow fresh seeds under the cursor and watch the blue noise reach
// out and fill around your hand; leave Auto on and a filled field dissolves and
// regrows from a new seed, so it never settles for long. Under reduced motion
// the full set is sampled once and drawn still — no loop, no drift, no pointer.
// The canvas is decorative and aria-hidden; a live region names what it is.

interface PoissonProps {
  className?: string
}

// Spacing band (minimum distance r) the dial rides, in CSS pixels. Small r is a
// fine even dust; large r a sparse constellation.
const R_MIN = 11
const R_MAX = 46
// Candidate throws per active point before it is spent (Bridson's k). 30 is the
// textbook value — enough that the set comes out genuinely maximal.
const K = 30
// Active-list steps advanced per frame while growing, so a fill takes roughly a
// second or two whatever the spacing, instead of snapping in on frame one.
const STEPS_PER_FRAME = 60
// A hard ceiling on points, so the densest spacing on a large canvas can never
// allocate or draw without bound.
const MAX_PTS = 4200
// Frames a finished field is held before Auto dissolves and regrows it.
const HOLD_FRAMES = 150
// Device-pixel-ratio cap — enough for crisp circles, not so high it wastes fill.
const DPR_CAP = 2

// Deterministic PRNG, so a cast seeds the same field every load and the loop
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

// Plain name for the spacing the dial currently sets, for the slider + readout.
function spacingName(r: number): string {
  if (r < 17) return 'a fine, even dust of points'
  if (r < 26) return 'an even weave'
  if (r < 36) return 'a loose, airy spread'
  return 'a sparse constellation'
}

// A small hand-built ARIA slider, modelled on the family's others: a focusable
// track, arrow keys stepping the value, pointer drag, Home/End.
function SpacingSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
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
    const step = e.shiftKey ? 0.1 : 0.02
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

  return (
    <div className="flex items-center justify-between gap-4">
      <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Spacing</span>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Minimum spacing between points"
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={value}
        aria-valuetext={spacingName(R_MIN + value * (R_MAX - R_MIN))}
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

export function Poisson({ className = '' }: PoissonProps) {
  const reduce = useReducedMotion()
  const id = useId()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Slider 0..1 maps linearly onto the spacing band (bigger value = looser).
  const [spacing, setSpacing] = useState(0.34)
  const [discs, setDiscs] = useState(true)
  const [auto, setAuto] = useState(true)
  // A monotonically increasing token so Recast reseeds even when nothing changed.
  const [cast, setCast] = useState(0)

  const r = R_MIN + spacing * (R_MAX - R_MIN)
  const name = spacingName(r)

  // Live control values the loop reads, kept in refs so the animation effect
  // does not restart on every slider tick.
  const spacingRef = useRef(spacing)
  spacingRef.current = spacing
  const discsRef = useRef(discs)
  discsRef.current = discs
  const autoRef = useRef(auto)
  autoRef.current = auto

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(DPR_CAP, window.devicePixelRatio || 1)
    let W = 0
    let H = 0
    // The sampling state, all preallocated and reused across frames.
    let cap = 0
    let px = new Float32Array(0)
    let py = new Float32Array(0)
    let birth = new Int32Array(0) // frame each point was placed, for age colour
    let nPts = 0
    let active = new Int32Array(0)
    let nActive = 0
    let cell = 1
    let gw = 0
    let gh = 0
    let grid = new Int32Array(0) // point index per grid cell, -1 empty
    let rPx = 20 // the live minimum distance in device px
    let rng = mulberry32(1)
    let raf = 0
    let frame = 0
    let fullAt = -1 // frame the active list emptied, or -1 while growing

    // The pointer, eased, that sows fresh seeds while pressed over the field.
    const cur = { x: -1, y: -1, down: false, lastSow: -999 }

    function gridIndex(x: number, y: number) {
      return Math.floor(y / cell) * gw + Math.floor(x / cell)
    }

    // True if (x,y) is clear of every placed point within the minimum distance.
    function clearAt(x: number, y: number) {
      const gx = Math.floor(x / cell)
      const gy = Math.floor(y / cell)
      const r2 = rPx * rPx
      const x0 = Math.max(0, gx - 2)
      const x1 = Math.min(gw - 1, gx + 2)
      const y0 = Math.max(0, gy - 2)
      const y1 = Math.min(gh - 1, gy + 2)
      for (let yy = y0; yy <= y1; yy++) {
        for (let xx = x0; xx <= x1; xx++) {
          const qi = grid[yy * gw + xx]
          if (qi < 0) continue
          const dx = px[qi] - x
          const dy = py[qi] - y
          if (dx * dx + dy * dy < r2) return false
        }
      }
      return true
    }

    // Place a point, record its birth frame, register it in the grid and the
    // active list. Returns false if the ceiling is reached.
    function place(x: number, y: number) {
      if (nPts >= cap) return false
      const i = nPts++
      px[i] = x
      py[i] = y
      birth[i] = frame
      grid[gridIndex(x, y)] = i
      active[nActive++] = i
      return true
    }

    // Lay out the grid for the current r and seed a fresh field from one point.
    function seed() {
      rPx = Math.max(4, (R_MIN + spacingRef.current * (R_MAX - R_MIN)) * dpr)
      cell = rPx / Math.SQRT2
      gw = Math.max(1, Math.ceil(W / cell))
      gh = Math.max(1, Math.ceil(H / cell))
      cap = Math.min(MAX_PTS, gw * gh)
      if (px.length < cap) {
        px = new Float32Array(cap)
        py = new Float32Array(cap)
        birth = new Int32Array(cap)
        active = new Int32Array(cap)
      }
      if (grid.length < gw * gh) grid = new Int32Array(gw * gh)
      grid.fill(-1, 0, gw * gh)
      nPts = 0
      nActive = 0
      fullAt = -1
      rng = mulberry32(0x9e37 + cast * 0x85ebca6b)
      place(W * rng(), H * rng())
    }

    // Advance Bridson's active list by one step: pick a random active point,
    // throw K candidates into its [r, 2r) annulus, keep the first that lands
    // clear. If none do, the point is spent and leaves the list.
    function step() {
      if (nActive === 0) return
      const ai = (rng() * nActive) | 0
      const i = active[ai]
      const ox = px[i]
      const oy = py[i]
      for (let t = 0; t < K; t++) {
        const ang = 2 * Math.PI * rng()
        const rad = rPx * (1 + rng())
        const x = ox + Math.cos(ang) * rad
        const y = oy + Math.sin(ang) * rad
        if (x < 0 || x >= W || y < 0 || y >= H) continue
        if (clearAt(x, y)) {
          if (!place(x, y)) {
            nActive = 0
            return
          }
          return
        }
      }
      // Spent: swap-remove from the active list.
      active[ai] = active[--nActive]
    }

    // Sow a fresh active seed under the pointer if there is room, resuming
    // growth if the field had filled. Throttled so a drag lays a clean trail.
    function sow() {
      if (!cur.down || cur.x < 0) return
      if (frame - cur.lastSow < 2) return
      cur.lastSow = frame
      const x = cur.x * dpr
      const y = cur.y * dpr
      if (x < 0 || x >= W || y < 0 || y >= H) return
      if (clearAt(x, y) && place(x, y)) fullAt = -1
    }

    // Age → colour: fresh points glow lime at the growing front, cooling to
    // teal over ~AGE frames as they settle. alpha lets them fade in.
    const AGE = 42
    function paint() {
      ctx!.clearRect(0, 0, W, H)
      const drawR = discsRef.current ? rPx * 0.46 : Math.max(1.4 * dpr, Math.min(3 * dpr, rPx * 0.2))
      for (let i = 0; i < nPts; i++) {
        const a = Math.min(1, (frame - birth[i]) / AGE)
        // lime (220,248,124) front -> teal (46,150,140) settled
        const rr = Math.round(220 + (46 - 220) * a)
        const gg = Math.round(248 + (150 - 248) * a)
        const bb = Math.round(124 + (140 - 124) * a)
        const fade = Math.min(1, (frame - birth[i]) / 8) // quick fade-in
        ctx!.beginPath()
        ctx!.arc(px[i], py[i], drawR, 0, Math.PI * 2)
        ctx!.fillStyle = `rgba(${rr},${gg},${bb},${(discsRef.current ? 0.9 : 1) * fade})`
        ctx!.fill()
      }
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      const w = Math.max(1, Math.round(rect.width * dpr))
      const h = Math.max(1, Math.round(rect.height * dpr))
      if (w === W && h === H && nPts) return false
      W = w
      H = h
      canvas!.width = W
      canvas!.height = H
      seed()
      return true
    }

    function onMove(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      cur.x = e.clientX - rect.left
      cur.y = e.clientY - rect.top
    }
    function onDown(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      cur.x = e.clientX - rect.left
      cur.y = e.clientY - rect.top
      cur.down = true
    }
    function onUp() {
      cur.down = false
    }
    function onLeave() {
      cur.down = false
      cur.x = -1
      cur.y = -1
    }

    resize()

    if (reduce) {
      // Sample the full set once (bounded) and draw it still — no loop, no
      // drift, no pointer.
      const render = () => {
        let guard = cap * K + 10000
        while (nActive > 0 && guard-- > 0) step()
        // Age everything so the still frame reads as a settled (teal) field.
        frame += AGE + 10
        paint()
      }
      render()
      const ro = new ResizeObserver(() => {
        if (resize()) render()
      })
      ro.observe(canvas)
      return () => ro.disconnect()
    }

    function tick() {
      frame++
      // Resow r if the spacing dial moved enough to matter (a real change
      // reseeds, like a Recast, since the whole set depends on r).
      const wantR = (R_MIN + spacingRef.current * (R_MAX - R_MIN)) * dpr
      if (Math.abs(wantR - rPx) > 0.5) seed()

      if (nActive > 0) {
        for (let s = 0; s < STEPS_PER_FRAME; s++) step()
        if (nActive === 0) fullAt = frame
      } else if (autoRef.current && fullAt >= 0 && frame - fullAt > HOLD_FRAMES) {
        // Dissolve and regrow from a fresh seed so the field never settles.
        rng = mulberry32((frame * 0x27d4eb2d) >>> 0)
        grid.fill(-1, 0, gw * gh)
        nPts = 0
        nActive = 0
        fullAt = -1
        place(W * rng(), H * rng())
      }
      sow()
      paint()
      raf = requestAnimationFrame(tick)
    }

    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('pointerleave', onLeave)
    const ro = new ResizeObserver(() => {
      resize()
    })
    ro.observe(canvas)
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      ro.disconnect()
    }
    // spacingRef/discsRef/autoRef carry live control values into the loop so the
    // effect never restarts on a control tick; `cast` restarts it to reseed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, cast])

  return (
    <div className={`flex flex-col items-center gap-7 ${className}`}>
      <div className="relative w-full overflow-hidden rounded-3xl border border-white/10 bg-[#040404] shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9),inset_0_0_60px_rgba(0,0,0,0.6)]">
        <canvas ref={canvasRef} aria-hidden className="block h-[300px] w-full touch-none sm:h-[380px]" />
      </div>

      {/* Controls — real, labelled, keyboard-drivable. */}
      <div className="w-full max-w-[520px] space-y-4 rounded-3xl border border-white/10 bg-white/[0.02] p-5">
        <SpacingSlider value={spacing} onChange={setSpacing} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Discs</span>
          <button
            type="button"
            role="switch"
            aria-checked={discs}
            aria-label="Draw each point as a circle just under the minimum distance, so the packing is visible"
            onClick={() => setDiscs((v) => !v)}
            className={`relative h-7 w-12 rounded-full border transition-colors ${
              discs ? 'border-[#DCF87C]/60 bg-[#DCF87C]/20' : 'border-white/15 bg-white/[0.04]'
            }`}
          >
            <span
              aria-hidden
              className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all ${
                discs ? 'left-[calc(100%-1.375rem)] bg-[#DCF87C]' : 'left-0.5 bg-white/50'
              }`}
            />
          </button>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Auto</span>
          <button
            type="button"
            role="switch"
            aria-checked={auto}
            aria-label="Let a filled field dissolve and regrow from a new seed, so it keeps moving"
            onClick={() => setAuto((v) => !v)}
            className={`relative h-7 w-12 rounded-full border transition-colors ${
              auto ? 'border-[#DCF87C]/60 bg-[#DCF87C]/20' : 'border-white/15 bg-white/[0.04]'
            }`}
          >
            <span
              aria-hidden
              className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all ${
                auto ? 'left-[calc(100%-1.375rem)] bg-[#DCF87C]' : 'left-0.5 bg-white/50'
              }`}
            />
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="max-w-[16rem] text-xs leading-snug text-white/40">
            Now <span className="text-white/70">{name}</span>.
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
          ? `Blue-noise sampling by Bridson's algorithm: points placed as evenly as possible while staying random, none closer than a minimum distance. Sampled once at ${name} and held still. Change the spacing to study a different minimum distance.`
          : `Blue-noise sampling by Bridson's algorithm: a point distribution that is as evenly spread as possible while staying genuinely random, no two points closer than a set minimum distance and no visible grid. The even front grows outward a few dozen steps a frame until the plane is tiled as densely as the spacing allows. Set the spacing, turn Discs on to see the minimum distance as a packing of circles, drag to sow fresh seeds under the cursor, and leave Auto on so a filled field dissolves and regrows. Currently ${name}.`}
      </span>
    </div>
  )
}
