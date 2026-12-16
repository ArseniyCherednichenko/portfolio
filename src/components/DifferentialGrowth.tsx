import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

// Differential growth — the emergence toy the family was missing on the other
// side of its growth models. Where the DLA next door freezes wandering walkers
// into a branching crystal and the Morphogen grows a leopard's spots out of two
// reacting chemicals, this grows a *boundary*: a single closed loop of points,
// each held to its two neighbours by a short spring and pushed off every point
// near it by a soft repulsion. On its own that is just a tense circle. The one
// extra rule makes it alive — wherever an edge stretches past a length it is
// split, a new point inserted at the midpoint. So the loop only ever gains
// perimeter, never area, and a curve with too much length for its space has no
// choice but to buckle; the repulsion forbids it from crossing itself, so the
// slack folds back on the slack beside it. What falls out is not drawn by any
// hand: the meandering, brain-coral, fingerprint convolutions that real growing
// tissue, lichen margins, and wrinkling membranes make, out of three local
// rules that know nothing of the shape they add up to.
//
// It is an instrument, not a fixed figure. The fold dial sets how far a point
// feels its neighbours (a wide reach grows a few broad lobes, a tight reach a
// dense fine mesh), and smoothing trades a rounded coral for a crinkled one.
// A soft disc keeps the membrane off the walls so the folding fills the frame
// rather than flattening against it; drag across it while it grows and the
// pointer is a blunt finger pressing the tissue, carving a channel the folds
// grow around. Everything is deterministic: the symmetry-breaking jitter comes
// from a seeded mulberry32, not Math.random or the wall clock, so a given cast
// grows the same coral every load, and Recast reseeds for a new one. Each point
// is coloured by when it was born — a teal core out to a bright lime growth
// front — so the order the tissue laid itself down reads straight off the line.
// Under reduced motion the whole membrane is relaxed in one bounded pass and
// held still, with no jitter and no pointer. The canvas is decorative and
// aria-hidden; a live region names what it is doing.

interface DifferentialGrowthProps {
  className?: string
}

const SEED = 0x9e3779b9
const INIT_NODES = 64
const MAX_NODES = 1350
const BANDS = 5

// Deterministic PRNG, so a cast grows the same coral every load and the loop
// never touches Math.random.
function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// The character of the membrane the current reach grows, named plainly — the
// slider's value, turned into language for the live region and the readout.
function foldName(fold: number): string {
  if (fold < 0.28) return 'a few broad lobes'
  if (fold < 0.52) return 'a looping, open coral'
  if (fold < 0.74) return 'a meandering fold'
  return 'a dense, fine-grained mesh'
}

interface Node {
  x: number
  y: number
  born: number
}

// A small hand-built ARIA slider (fold reach), modelled on the family's others:
// a focusable track, arrow keys stepping the value, pointer drag, Home/End.
function FoldSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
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
      <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Fold</span>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Fold reach"
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={value}
        aria-valuetext={foldName(value)}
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

export function DifferentialGrowth({ className = '' }: DifferentialGrowthProps) {
  const reduce = useReducedMotion()
  const id = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [fold, setFold] = useState(0.5)
  const [smooth, setSmooth] = useState(true)
  // A monotonically increasing token so Recast reseeds even when nothing else
  // changed.
  const [cast, setCast] = useState(0)

  const name = foldName(fold)

  // Live geometry + sim state, all off the React render path.
  const sizeRef = useRef(0)
  const dprRef = useRef(1)
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false })
  const simRef = useRef<{ nodes: Node[]; born: number; rng: () => number }>({
    nodes: [],
    born: 0,
    rng: mulberry32(SEED),
  })
  // Reusable force buffers, grown as the membrane does.
  const fxRef = useRef<Float64Array>(new Float64Array(MAX_NODES + 8))
  const fyRef = useRef<Float64Array>(new Float64Array(MAX_NODES + 8))

  // Keep the live values the loop reads in refs so the animation effect does not
  // restart on every slider tick — a restart would snap the coral back to a ring.
  const foldRef = useRef(fold)
  const smoothRef = useRef(smooth)
  foldRef.current = fold
  smoothRef.current = smooth

  // Seed a fresh ring of points in the centre of the current square.
  const seedRing = useCallback(() => {
    const s = sizeRef.current
    const cx = s / 2
    const cy = s / 2
    const r = s * 0.07
    const sim = simRef.current
    sim.rng = mulberry32(SEED + cast * 0x1000193)
    sim.born = 0
    const nodes: Node[] = []
    for (let i = 0; i < INIT_NODES; i++) {
      const a = (i / INIT_NODES) * Math.PI * 2
      nodes.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, born: sim.born++ })
    }
    sim.nodes = nodes
  }, [cast])

  // Paint the whole membrane: the closed line, stroked in colour bands by the
  // age of each point so the growth front reads brightest. Transparent canvas
  // over the container's own dark radial, cleared every frame.
  const paint = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const s = sizeRef.current
    const dpr = dprRef.current
    const nodes = simRef.current.nodes
    const n = nodes.length
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, s, s)
    if (n < 2) return

    // Newest born value, so age normalises to [0, 1] against the live front.
    const maxBorn = simRef.current.born || 1
    const lw = Math.max(1, s / 300) * 1.35
    ctx.lineWidth = lw
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'

    // Draw the closed loop as a smooth curve rather than straight chords: for
    // each point, a short quadratic runs from the midpoint of the edge behind it
    // to the midpoint of the edge ahead, with the point itself as the control —
    // the standard way to round a polyline into an organic curve. Each little arc
    // is grouped into an age band by its own point's birth, so a handful of
    // stroke calls colour the whole membrane from old core to fresh front.
    const paths: Path2D[] = Array.from({ length: BANDS }, () => new Path2D())
    for (let i = 0; i < n; i++) {
      const prev = nodes[(i - 1 + n) % n]
      const cur = nodes[i]
      const next = nodes[(i + 1) % n]
      const mx0 = (prev.x + cur.x) / 2
      const my0 = (prev.y + cur.y) / 2
      const mx1 = (cur.x + next.x) / 2
      const my1 = (cur.y + next.y) / 2
      let band = Math.floor((cur.born / maxBorn) * BANDS)
      if (band >= BANDS) band = BANDS - 1
      if (band < 0) band = 0
      paths[band].moveTo(mx0, my0)
      paths[band].quadraticCurveTo(cur.x, cur.y, mx1, my1)
    }

    // Teal core -> bright lime front. The newest band glows a little.
    for (let band = 0; band < BANDS; band++) {
      const t = band / (BANDS - 1)
      const r = Math.round(60 + t * 160)
      const g = Math.round(170 + t * 78)
      const bl = Math.round(150 - t * 26)
      ctx.strokeStyle = `rgb(${r}, ${g}, ${bl})`
      if (band === BANDS - 1 && !reduce) {
        ctx.shadowBlur = lw * 3
        ctx.shadowColor = 'rgba(220,248,124,0.5)'
      } else {
        ctx.shadowBlur = 0
      }
      ctx.stroke(paths[band])
    }
    ctx.shadowBlur = 0
  }, [reduce])

  // One physics substep: spring to neighbours, soft repulsion from everything
  // nearby (via a cell grid so it stays near-linear), a disc that keeps the
  // membrane off the walls, a seeded jitter to break symmetry, and the pointer
  // as a blunt repulsor. Then split any edge that has stretched too far.
  const substep = useCallback(() => {
    const sim = simRef.current
    const nodes = sim.nodes
    const n = nodes.length
    if (n < 3) return
    const s = sizeRef.current
    const cx = s / 2
    const cy = s / 2

    // Reach scales with the fold dial: a wide reach spaces points far apart (a
    // few broad lobes), a tight reach packs them (a fine mesh).
    const reach = s * (0.064 - foldRef.current * 0.044) // ~0.064 .. 0.020
    const segLen = reach * 0.46
    const splitLen = reach * 0.92
    const ka = smoothRef.current ? 0.64 : 0.4 // neighbour spring (smoothing)
    const kr = 0.6 // repulsion
    const kj = s * 0.00012 // jitter — just enough to break symmetry, not spike
    const rBound = s * 0.455 // soft containment disc
    const kc = 0.09
    const maxDisp = segLen * 0.7 // clamp a step so nothing blows up

    const fx = fxRef.current
    const fy = fyRef.current
    fx.fill(0, 0, n)
    fy.fill(0, 0, n)

    // --- neighbour springs (pull toward each neighbour at the target length) ---
    for (let i = 0; i < n; i++) {
      const a = nodes[i]
      const p = nodes[(i - 1 + n) % n]
      const q = nodes[(i + 1) % n]
      for (const nb of [p, q]) {
        let dx = nb.x - a.x
        let dy = nb.y - a.y
        const d = Math.hypot(dx, dy) || 1e-6
        const pull = (d - segLen) / d
        dx *= pull
        dy *= pull
        fx[i] += dx * ka
        fy[i] += dy * ka
      }
    }

    // --- repulsion via a uniform cell grid keyed by the reach ---
    const cell = reach
    const grid = new Map<number, number[]>()
    const cols = Math.max(1, Math.ceil(s / cell) + 1)
    const keyOf = (x: number, y: number) => {
      const gx = Math.max(0, Math.min(cols - 1, Math.floor(x / cell)))
      const gy = Math.max(0, Math.min(cols - 1, Math.floor(y / cell)))
      return gy * cols + gx
    }
    for (let i = 0; i < n; i++) {
      const k = keyOf(nodes[i].x, nodes[i].y)
      const arr = grid.get(k)
      if (arr) arr.push(i)
      else grid.set(k, [i])
    }
    const reach2 = reach * reach
    for (let i = 0; i < n; i++) {
      const a = nodes[i]
      const gx = Math.max(0, Math.min(cols - 1, Math.floor(a.x / cell)))
      const gy = Math.max(0, Math.min(cols - 1, Math.floor(a.y / cell)))
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const nx = gx + ox
          const ny = gy + oy
          if (nx < 0 || ny < 0 || nx >= cols || ny >= cols) continue
          const bucket = grid.get(ny * cols + nx)
          if (!bucket) continue
          for (const j of bucket) {
            if (j === i) continue
            const dx = a.x - nodes[j].x
            const dy = a.y - nodes[j].y
            const d2 = dx * dx + dy * dy
            if (d2 >= reach2 || d2 < 1e-9) continue
            const d = Math.sqrt(d2)
            const f = (1 - d / reach) * kr
            fx[i] += (dx / d) * f * reach * 0.5
            fy[i] += (dy / d) * f * reach * 0.5
          }
        }
      }
    }

    // --- containment disc, jitter, pointer ---
    const ptr = pointerRef.current
    const ptrR = s * 0.11
    for (let i = 0; i < n; i++) {
      const a = nodes[i]
      const dx = a.x - cx
      const dy = a.y - cy
      const r = Math.hypot(dx, dy) || 1e-6
      if (r > rBound) {
        const over = r - rBound
        fx[i] -= (dx / r) * over * kc
        fy[i] -= (dy / r) * over * kc
      }
      fx[i] += (sim.rng() - 0.5) * kj
      fy[i] += (sim.rng() - 0.5) * kj
      if (ptr.active) {
        const px = a.x - ptr.x
        const py = a.y - ptr.y
        const pd = Math.hypot(px, py)
        if (pd < ptrR && pd > 1e-6) {
          const f = (1 - pd / ptrR) * ptrR * 0.22
          fx[i] += (px / pd) * f
          fy[i] += (py / pd) * f
        }
      }
    }

    // --- integrate, clamped and kept in the frame ---
    const m = s * 0.02
    for (let i = 0; i < n; i++) {
      let dx = fx[i]
      let dy = fy[i]
      const dd = Math.hypot(dx, dy)
      if (dd > maxDisp) {
        dx = (dx / dd) * maxDisp
        dy = (dy / dd) * maxDisp
      }
      const a = nodes[i]
      a.x = Math.max(m, Math.min(s - m, a.x + dx))
      a.y = Math.max(m, Math.min(s - m, a.y + dy))
    }

    // --- growth: split any edge that has stretched past the limit ---
    if (n < MAX_NODES) {
      let inserted = 0
      const budget = Math.min(70, MAX_NODES - n)
      for (let i = 0; i < nodes.length && inserted < budget; i++) {
        const a = nodes[i]
        const b = nodes[(i + 1) % nodes.length]
        const d = Math.hypot(b.x - a.x, b.y - a.y)
        if (d > splitLen) {
          nodes.splice(i + 1, 0, {
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
            born: sim.born++,
          })
          inserted++
          i++ // skip the freshly inserted node
        }
      }
    }
  }, [])

  // Size the canvas to the square container at device resolution. On a resize
  // the existing membrane is scaled to the new size so the shape is kept rather
  // than snapped back to a ring.
  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const resize = () => {
      const s = Math.round(wrap.clientWidth)
      if (!s) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const prev = sizeRef.current
      sizeRef.current = s
      dprRef.current = dpr
      canvas.width = s * dpr
      canvas.height = s * dpr
      canvas.style.height = `${s}px`
      const nodes = simRef.current.nodes
      if (prev && nodes.length) {
        const k = s / prev
        for (const node of nodes) {
          node.x *= k
          node.y *= k
        }
      } else if (!nodes.length) {
        seedRing()
      }
      paint()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [seedRing, paint])

  // The growth loop: on a fresh cast, reseed the ring and grow the membrane over
  // time, splitting edges and relaxing the whole thing each frame. Reduced
  // motion relaxes a whole membrane in one bounded pass and holds it still.
  useEffect(() => {
    if (!sizeRef.current) return
    seedRing()

    if (reduce) {
      // Grow and relax to a settled coral in one synchronous, bounded pass.
      for (let step = 0; step < 520; step++) substep()
      paint()
      return
    }

    let raf = 0
    const tick = () => {
      // Two substeps a frame early (fast buckling) easing to one as it fills.
      substep()
      if (simRef.current.nodes.length < MAX_NODES * 0.7) substep()
      paint()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [cast, reduce, seedRing, substep, paint])

  // Pointer carving — map client coords into canvas space; only while growing.
  const onPointerMove = (e: React.PointerEvent) => {
    if (reduce) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * sizeRef.current,
      y: ((e.clientY - rect.top) / rect.height) * sizeRef.current,
      active: true,
    }
  }
  const onPointerLeave = () => {
    pointerRef.current.active = false
  }

  return (
    <div className={`flex flex-col items-center gap-7 ${className}`}>
      <div
        ref={wrapRef}
        className="relative aspect-square w-full max-w-[440px] overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(120%_120%_at_30%_20%,#111,#050505)] shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9),inset_0_0_60px_rgba(0,0,0,0.6)]"
      >
        <canvas
          ref={canvasRef}
          aria-hidden
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          className="absolute inset-0 h-full w-full touch-none"
        />
      </div>

      {/* Controls — real, labelled, keyboard-drivable. */}
      <div className="w-full max-w-[440px] space-y-4 rounded-3xl border border-white/10 bg-white/[0.02] p-5">
        <FoldSlider value={fold} onChange={setFold} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Smoothing</span>
          <button
            type="button"
            role="switch"
            aria-checked={smooth}
            aria-label="Smooth the folds"
            onClick={() => setSmooth((v) => !v)}
            className={`relative h-7 w-12 rounded-full border transition-colors ${
              smooth ? 'border-[#DCF87C]/60 bg-[#DCF87C]/20' : 'border-white/15 bg-white/[0.04]'
            }`}
          >
            <span
              aria-hidden
              className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all ${
                smooth ? 'left-[calc(100%-1.375rem)] bg-[#DCF87C]' : 'left-0.5 bg-white/50'
              }`}
            />
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="max-w-[14rem] text-xs leading-snug text-white/40">
            Now growing <span className="text-white/70">{name}</span>.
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
          ? `Differential growth, showing ${name} grown in full and held still. Change the fold reach or the smoothing to grow a different membrane.`
          : `Differential growth: a closed loop of points springs to its neighbours, pushes off everything near it, and splits any edge that stretches too far, so the line gains length it has no room for and folds into ${name}. Set the fold reach and the smoothing, drag across it to carve a channel, or recast to regrow.`}
      </span>
    </div>
  )
}
