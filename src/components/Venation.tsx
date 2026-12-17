import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

// Venation — the growth model this family was missing between its others. Where
// the differential-growth loop next door grows a *boundary* that folds because
// it cannot cross itself, the DLA freezes wandering walkers into a crystal, and
// the fractal tree repeats one self-similar rule forever, this grows a *network*
// that reaches. It is space colonization — the Runions et al. model of how a
// leaf lays down its veins — and it needs only two ingredients: a seed at the
// base of the blade, and a cloud of scattered "auxin" sources above it, the
// growth hormone a real leaf floods its tissue with. Each step every source
// looks for the nearest vein tip within its reach and tugs on it; every tip that
// is wanted by one or more sources grows one short segment toward the average of
// them; and any source a vein has come close enough to touch is spent, and
// vanishes. So the veins reach up into exactly the empty space that still holds
// hormone, forking wherever two pockets pull one tip two ways, until the whole
// field is drunk. Nothing decides where a branch goes — the branches are only
// the shadow the emptying field casts. (A tip the sources surround from all
// sides nets no pull; rather than let it orbit the cluster forever, it stops and
// the cluster counts as reached, so the field always empties.)
//
// What falls out of those three local rules is the thing hands never get right:
// the fork angles, the taper, the way a trunk commits to a direction and only
// the twigs fidget — the venation of a leaf, the arbor of a neuron, the delta of
// a river, a bolt of lichen. It is an instrument, not a fixed figure. The density
// dial sets how much hormone the field holds and how far each source can reach,
// so a sparse field grows a few bold boughs and a rich one a fine capillary net;
// taper thickens every vein by how much of the tree drinks through it — computed
// from the real subtree size, so the trunk swells and the tips stay hairline —
// or drops to an even filament. Everything is seeded: the source cloud comes from
// a fixed mulberry32, not Math.random or the wall clock, so a cast grows the same
// tree every load, and Recast reseeds for a new one. Each vein is coloured by
// when it was laid down, a teal core out to a bright lime growth front, so the
// order the network reached reads straight off the lines. Drag across it while it
// grows and your pointer seeds fresh hormone, so the veins turn and reach toward
// your hand. Under reduced motion the whole tree is grown to exhaustion in one
// bounded pass and held still, with no pointer. The canvas is decorative and
// aria-hidden; a live region names what it is doing.

interface VenationProps {
  className?: string
}

const SEED = 0x1b873593
const MAX_NODES = 3200
const BANDS = 5
const WB = 6 // width buckets, for grouped strokes
// A tip whose sources pull it from opposing sides nets near zero: it is
// enveloped by a local cluster it will never reach by growing. Below this
// resultant-per-voter ratio the tip stops and the cluster is counted as drunk,
// so the field always empties instead of a tip orbiting it forever.
const ENVELOPE = 0.33

// Deterministic PRNG, so a cast grows the same tree every load and the loop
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

// The character of the network the current density grows, named plainly — the
// slider's value, turned into language for the live region and the readout.
function densityName(d: number): string {
  if (d < 0.28) return 'a few bold boughs'
  if (d < 0.52) return 'an open branching'
  if (d < 0.74) return 'a dense venation'
  return 'a fine capillary net'
}

interface Node {
  x: number
  y: number
  born: number
  parent: number
}

// A small hand-built ARIA slider (density), modelled on the family's others: a
// focusable track, arrow keys stepping the value, pointer drag, Home/End.
function DensitySlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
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
      <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Density</span>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Hormone density"
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={value}
        aria-valuetext={densityName(value)}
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

export function Venation({ className = '' }: VenationProps) {
  const reduce = useReducedMotion()
  const id = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [density, setDensity] = useState(0.5)
  const [taper, setTaper] = useState(true)
  // A monotonically increasing token so Recast reseeds even when nothing else
  // changed.
  const [cast, setCast] = useState(0)

  const name = densityName(density)

  // Live geometry + sim state, all off the React render path.
  const sizeRef = useRef(0)
  const dprRef = useRef(1)
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false })
  const simRef = useRef<{
    nodes: Node[]
    attractors: { x: number; y: number }[]
    born: number
    rng: () => number
    dirty: boolean
    done: boolean
  }>({ nodes: [], attractors: [], born: 0, rng: mulberry32(SEED), dirty: true, done: false })

  // Reusable per-node vote buffers (direction sum + count), grown with the tree.
  const vxRef = useRef<Float64Array>(new Float64Array(MAX_NODES + 8))
  const vyRef = useRef<Float64Array>(new Float64Array(MAX_NODES + 8))
  const vnRef = useRef<Int32Array>(new Int32Array(MAX_NODES + 8))
  // Reusable subtree-weight buffer for paint-time taper.
  const wRef = useRef<Float64Array>(new Float64Array(MAX_NODES + 8))

  // Keep the live values the loop reads in refs so the animation effect does not
  // restart on every slider tick.
  const taperRef = useRef(taper)
  taperRef.current = taper

  // Density, resolved into the model's three lengths plus the field's richness.
  // The growth step shrinks with density (finer veins); the kill and reach
  // lengths scale off it so the model's proportions hold at any fineness — a
  // generous reach keeps many fronts coherent, a kill at ~2.4 steps empties a
  // source within a step or two of arrival.
  const paramsOf = useCallback((s: number, d: number) => {
    const segLen = s * (0.015 - d * 0.007) // 0.015 .. 0.008 — the growth step
    const killDist = segLen * 2.4 // a source this close to a vein is spent
    const attractDist = segLen * 17 // a source's reach for a tip to tug on
    const nAttr = Math.round(500 + d * 1150) // the field's hormone count
    return { segLen, killDist, attractDist, nAttr }
  }, [])

  // Seed a fresh field: plant one root at the base of the frame and scatter auxin
  // sources through an upward leaf-blade above it (seeded, rejection-sampled into
  // an oval and held off the root), so growth has a direction to reach and forks
  // instead of stalling at the centre of a symmetric cloud.
  const seedField = useCallback(() => {
    const s = sizeRef.current
    const sim = simRef.current
    sim.rng = mulberry32(SEED + cast * 0x1000193)
    sim.born = 0
    const { nAttr, killDist } = paramsOf(s, density)
    const rootX = s / 2
    const rootY = s * 0.9
    const m = s * 0.06
    const attractors: { x: number; y: number }[] = []
    let guard = 0
    while (attractors.length < nAttr && guard < nAttr * 25) {
      guard++
      const x = m + sim.rng() * (s - 2 * m)
      const y = m + sim.rng() * (s * 0.86 - m)
      // oval blade mask, centred high in the frame
      const nx = (x - s / 2) / (s * 0.44)
      const ny = (y - s * 0.42) / (s * 0.42)
      if (nx * nx + ny * ny > 1) continue
      if (Math.hypot(x - rootX, y - rootY) < killDist * 1.6) continue
      attractors.push({ x, y })
    }
    sim.attractors = attractors
    sim.nodes = [{ x: rootX, y: rootY, born: sim.born++, parent: -1 }]
    sim.dirty = true
    sim.done = false
  }, [cast, density, paramsOf])

  // Paint the whole tree: each node's segment to its parent, grouped into a
  // small grid of (age band × width bucket) Path2Ds so a few dozen stroke calls
  // colour the network from old core to fresh front and taper it from trunk to
  // tip. Transparent canvas over the container's own dark radial, cleared every
  // frame.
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

    const unit = s / 440
    const maxBorn = simRef.current.born || 1
    const taperOn = taperRef.current

    // Subtree weight in one backward pass: a child's index always exceeds its
    // parent's (it is created later), so summing from the newest node down
    // accumulates every node's whole downstream count into its ancestors.
    const w = wRef.current
    for (let i = 0; i < n; i++) w[i] = 1
    for (let i = n - 1; i >= 1; i--) {
      const p = nodes[i].parent
      if (p >= 0) w[p] += w[i]
    }
    const logMax = Math.log(w[0] + 1) || 1

    // Width buckets: trunk (big weight) -> tip (weight 1). Even filament when
    // taper is off.
    const minW = 0.85 * unit
    const maxW = 3.5 * unit
    const widthForBucket = (b: number) => (taperOn ? minW + (b / (WB - 1)) * (maxW - minW) : 1.15 * unit)

    const paths: Path2D[] = Array.from({ length: BANDS * WB }, () => new Path2D())
    for (let i = 1; i < n; i++) {
      const node = nodes[i]
      const p = nodes[node.parent]
      if (!p) continue
      let band = Math.floor((node.born / maxBorn) * BANDS)
      if (band >= BANDS) band = BANDS - 1
      if (band < 0) band = 0
      let bucket = taperOn ? Math.floor((Math.log(w[i] + 1) / logMax) * WB) : 0
      if (bucket >= WB) bucket = WB - 1
      if (bucket < 0) bucket = 0
      const path = paths[band * WB + bucket]
      path.moveTo(p.x, p.y)
      path.lineTo(node.x, node.y)
    }

    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let band = 0; band < BANDS; band++) {
      const t = band / (BANDS - 1)
      const r = Math.round(60 + t * 160)
      const g = Math.round(170 + t * 78)
      const bl = Math.round(150 - t * 26)
      ctx.strokeStyle = `rgb(${r}, ${g}, ${bl})`
      const glow = band === BANDS - 1 && !reduce
      if (glow) {
        ctx.shadowBlur = 3 * unit
        ctx.shadowColor = 'rgba(220,248,124,0.5)'
      } else {
        ctx.shadowBlur = 0
      }
      for (let bucket = 0; bucket < WB; bucket++) {
        ctx.lineWidth = Math.max(0.6, widthForBucket(bucket))
        ctx.stroke(paths[band * WB + bucket])
      }
    }
    ctx.shadowBlur = 0
  }, [reduce])

  // One growth step of space colonization: every live source tugs on its nearest
  // vein tip within reach; every coherent tip grows one segment toward the average
  // pull; a tip whose pulls cancel is enveloped, so it stops and its cluster is
  // counted as drunk; every source a vein has reached is spent. Returns the step's
  // progress (nodes grown plus sources consumed) so the caller knows when the
  // field is empty.
  const grow = useCallback(() => {
    const sim = simRef.current
    const nodes = sim.nodes
    const n = nodes.length
    const attractors = sim.attractors
    if (n >= MAX_NODES || attractors.length === 0) return 0
    const s = sizeRef.current
    const { segLen, killDist, attractDist } = paramsOf(s, density)

    // Node grid keyed by the reach, so each source scans a few cells, not all.
    const cell = attractDist
    const cols = Math.max(1, Math.ceil(s / cell) + 1)
    const grid = new Map<number, number[]>()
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

    const vx = vxRef.current
    const vy = vyRef.current
    const vn = vnRef.current
    vx.fill(0, 0, n)
    vy.fill(0, 0, n)
    vn.fill(0, 0, n)
    // Which node each source voted for: -1 none, -2 reached (dead), else index.
    const voteNode = new Int32Array(attractors.length).fill(-1)

    const attractDist2 = attractDist * attractDist
    const killDist2 = killDist * killDist

    for (let ai = 0; ai < attractors.length; ai++) {
      const a = attractors[ai]
      const gx = Math.max(0, Math.min(cols - 1, Math.floor(a.x / cell)))
      const gy = Math.max(0, Math.min(cols - 1, Math.floor(a.y / cell)))
      let best = -1
      let bestD2 = attractDist2
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const nx = gx + ox
          const ny = gy + oy
          if (nx < 0 || ny < 0 || nx >= cols || ny >= cols) continue
          const bucket = grid.get(ny * cols + nx)
          if (!bucket) continue
          for (const j of bucket) {
            const dx = a.x - nodes[j].x
            const dy = a.y - nodes[j].y
            const d2 = dx * dx + dy * dy
            if (d2 < bestD2) {
              bestD2 = d2
              best = j
            }
          }
        }
      }
      if (best === -1) {
        // No vein in reach yet — the source waits for the front to arrive.
        continue
      }
      if (bestD2 <= killDist2) {
        // Reached — the source is spent and drops out of the field.
        voteNode[ai] = -2
        continue
      }
      // Tug the nearest tip toward this source, as a unit vector so a far source
      // never outweighs a near one.
      const dx = a.x - nodes[best].x
      const dy = a.y - nodes[best].y
      const d = Math.sqrt(bestD2) || 1e-6
      vx[best] += dx / d
      vy[best] += dy / d
      vn[best]++
      voteNode[ai] = best
    }

    // Mark enveloped tips: two or more voters whose unit pulls cancel to well
    // under the voter count have the tip surrounded, not ahead of them.
    const enveloped = new Uint8Array(n)
    for (let i = 0; i < n; i++) {
      if (vn[i] >= 2 && Math.hypot(vx[i], vy[i]) < ENVELOPE * vn[i]) enveloped[i] = 1
    }

    // Grow every coherent tip, one segment toward the average pull, with a seeded
    // sliver of jitter to break exact ties.
    let added = 0
    const m = s * 0.015
    for (let i = 0; i < n && nodes.length < MAX_NODES; i++) {
      if (vn[i] === 0 || enveloped[i]) continue
      let dx = vx[i]
      let dy = vy[i]
      const d = Math.hypot(dx, dy) || 1e-6
      dx /= d
      dy /= d
      dx += (sim.rng() - 0.5) * 0.12
      dy += (sim.rng() - 0.5) * 0.12
      const dd = Math.hypot(dx, dy) || 1e-6
      const nx = Math.max(m, Math.min(s - m, nodes[i].x + (dx / dd) * segLen))
      const ny = Math.max(m, Math.min(s - m, nodes[i].y + (dy / dd) * segLen))
      nodes.push({ x: nx, y: ny, born: sim.born++, parent: i })
      added++
    }

    // Rebuild the field: drop reached sources and the voters of any enveloped tip.
    const survivors: { x: number; y: number }[] = []
    let killed = 0
    for (let ai = 0; ai < attractors.length; ai++) {
      const v = voteNode[ai]
      if (v === -2) {
        killed++
        continue
      }
      if (v >= 0 && enveloped[v]) {
        killed++
        continue
      }
      survivors.push(attractors[ai])
    }
    sim.attractors = survivors
    const progress = added + killed
    if (progress > 0) sim.dirty = true
    return progress
  }, [density, paramsOf])

  // Size the canvas to the square container at device resolution. A resize scales
  // the live tree and field to the new size so the shape is kept, not snapped.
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
      const sim = simRef.current
      if (prev && sim.nodes.length) {
        const k = s / prev
        for (const node of sim.nodes) {
          node.x *= k
          node.y *= k
        }
        for (const a of sim.attractors) {
          a.x *= k
          a.y *= k
        }
      } else if (!sim.nodes.length) {
        seedField()
      }
      paint()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [seedField, paint])

  // The growth loop: on a fresh cast, reseed the field and reach the veins out
  // over time until the field is drunk, then idle (so the pointer can still feed
  // it). Reduced motion grows the whole tree to exhaustion in one bounded pass.
  useEffect(() => {
    if (!sizeRef.current) return
    seedField()

    if (reduce) {
      for (let step = 0; step < 1600; step++) {
        if (grow() === 0) break
      }
      paint()
      return
    }

    let raf = 0
    const tick = () => {
      const sim = simRef.current
      if (!sim.done && sim.attractors.length && sim.nodes.length < MAX_NODES) {
        const progress = grow()
        // No node grew and none was consumed — the field is empty or the rest is
        // out of reach, so idle until the pointer feeds it or a recast resets it.
        if (progress === 0) sim.done = true
      }
      if (sim.dirty) {
        paint()
        sim.dirty = false
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [cast, reduce, seedField, grow, paint])

  // Pointer feeding — map client coords into canvas space and drop a small seeded
  // cluster of fresh hormone near the pointer, so the veins turn and reach toward
  // the hand. Only while growing.
  const onPointerMove = (e: React.PointerEvent) => {
    if (reduce) return
    const canvas = canvasRef.current
    if (!canvas) return
    const sim = simRef.current
    if (sim.nodes.length >= MAX_NODES) return
    const rect = canvas.getBoundingClientRect()
    const s = sizeRef.current
    const px = ((e.clientX - rect.left) / rect.width) * s
    const py = ((e.clientY - rect.top) / rect.height) * s
    pointerRef.current = { x: px, y: py, active: true }
    const spread = s * 0.05
    for (let i = 0; i < 3; i++) {
      const a = sim.rng() * Math.PI * 2
      const r = sim.rng() * spread
      sim.attractors.push({ x: px + Math.cos(a) * r, y: py + Math.sin(a) * r })
    }
    sim.dirty = true
    sim.done = false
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
        <DensitySlider value={density} onChange={setDensity} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Taper</span>
          <button
            type="button"
            role="switch"
            aria-checked={taper}
            aria-label="Taper the veins by flow"
            onClick={() => {
              setTaper((v) => !v)
              simRef.current.dirty = true
            }}
            className={`relative h-7 w-12 rounded-full border transition-colors ${
              taper ? 'border-[#DCF87C]/60 bg-[#DCF87C]/20' : 'border-white/15 bg-white/[0.04]'
            }`}
          >
            <span
              aria-hidden
              className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all ${
                taper ? 'left-[calc(100%-1.375rem)] bg-[#DCF87C]' : 'left-0.5 bg-white/50'
              }`}
            />
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="max-w-[14rem] text-xs leading-snug text-white/40">
            Now reaching <span className="text-white/70">{name}</span>.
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
          ? `Venation, showing ${name} grown to exhaustion and held still. Change the density or the taper to grow a different tree.`
          : `Venation: a seed at the base reaches veins up toward a scattered cloud of growth hormone, each tip growing toward the sources nearest it and each source vanishing once a vein has reached it, so the branches fill exactly the space that still holds hormone and fork into ${name}. Set the density and the taper, drag across it to feed fresh hormone so the veins reach toward your pointer, or recast to regrow.`}
      </span>
    </div>
  )
}
