import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

// Percolation — site percolation on a square lattice, the geometric phase
// transition the shelf's physics was still missing. The Ising magnet beside it
// has a transition too, but a different kind: there a temperature drives spins
// to agree or disagree, and the order is in the energy. Here there is no energy
// and no dynamics at all — only geometry. Fill each cell of the grid, each
// independently, with probability p, and ask one question: do the filled cells
// join up into a cluster that reaches clear across the lattice?
//
// The astonishing answer is that the crossing does not come on gradually. Below
// a sharp critical probability the filled cells sit in small, separate islands,
// and no amount of patience connects them; above it, almost certainly, one
// giant cluster spans the whole grid edge to edge. The switch happens at a
// single value — for sites on the square lattice, p_c = 0.5927… — found only by
// computation, never solved in closed form. It is the cleanest example there is
// of a phase transition driven by nothing but connectivity: a coffee filter
// that suddenly lets water through, a forest fire that suddenly jumps the whole
// stand, a gel that suddenly sets, are all this one number.
//
// To make the transition the thing you watch, each cell is given a fixed random
// threshold once (a uniform value seeded from mulberry32, never Math.random or
// the wall clock), and a cell is "open" whenever that threshold falls below the
// current p. Raising p therefore only ever opens more cells, never closes them,
// so sweeping p is a smooth flood rather than a flicker — and this field slowly
// DRIFTS p back and forth across the critical band, the same trick the Ising
// magnet plays with temperature, so you see the giant cluster snap into being
// as p climbs past p_c and dissolve back into islands as it falls. Every frame
// the open cells are joined with a union-find pass; the one cluster that reaches
// from the top edge to the bottom — the percolating cluster — is lit in lime,
// the rest held in teal and dimmed by how small they are, so the backbone of the
// transition reads straight off the field. The Density dial sets the climate p;
// Drift can be switched off to hold a single p and study it. Drag across the
// field and your pointer wets a disc of cells open, so you can hand-build a
// bridge between two islands and watch a crossing appear under your cursor.
// Under reduced motion the field is computed once at the set density and drawn
// still — no loop, no drift, no pointer. The canvas is decorative and
// aria-hidden; a live region names what it is doing. Drawn as crisp cells (no
// smoothing) so the lattice stays honest at any size.

interface PercolationProps {
  className?: string
}

// Occupation-probability band the Density dial rides. Centred so the dial's
// middle sits just under the critical value and drift carries it across.
const P_MIN = 0.45
const P_MAX = 0.72
// The square-lattice site-percolation threshold, for the readout prose.
const P_C = 0.5927
// Drift: p breathes this far either side of the set climate, this slowly (in
// frames ~ an 18s round trip at 60fps), so it crosses the threshold both ways.
const DRIFT_AMP = 0.06
const DRIFT_PERIOD = 1100
// CSS pixels per lattice cell — larger is coarser and cheaper. The ImageData is
// drawn at grid resolution and the canvas box scales it up as crisp blocks.
const SCALE = 6
const MAXW = 170
const MAXH = 110

// Deterministic PRNG, so a cast seeds the same lattice every load and the loop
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

// The regime the current density sits in, named plainly for slider + readout.
function regimeName(p: number): string {
  if (p < 0.52) return 'sparse, isolated islands'
  if (p < P_C) return 'islands merging near the threshold'
  if (p < 0.66) return 'a cluster crossing edge to edge'
  return 'one cluster flooding the field'
}

// A small hand-built ARIA slider, modelled on the family's others: a focusable
// track, arrow keys stepping the value, pointer drag, Home/End.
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
        aria-label="Occupation density"
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={value}
        aria-valuetext={regimeName(P_MIN + value * (P_MAX - P_MIN))}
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

export function Percolation({ className = '' }: PercolationProps) {
  const reduce = useReducedMotion()
  const id = useId()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Slider 0..1 maps linearly onto the density band.
  const [density, setDensity] = useState(0.5)
  const [drift, setDrift] = useState(true)
  // A monotonically increasing token so Recast reseeds even when nothing else
  // changed.
  const [cast, setCast] = useState(0)

  const climateP = P_MIN + density * (P_MAX - P_MIN)
  const name = regimeName(climateP)

  // Keep the live values the loop reads in refs so the animation effect does not
  // restart on every slider tick.
  const densityRef = useRef(density)
  densityRef.current = density
  const driftRef = useRef(drift)
  driftRef.current = drift

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let cols = 0
    let rows = 0
    let n = 0
    // Per-cell fixed threshold (the random value), the pointer wetness boost,
    // the union-find parent/rank and the resolved root label, all reused across
    // frames so a steady loop never allocates.
    let val = new Float32Array(0)
    let boost = new Float32Array(0)
    let parent = new Int32Array(0)
    let rank = new Uint8Array(0)
    let root = new Int32Array(0)
    let size = new Int32Array(0)
    let image: ImageData | null = null
    let raf = 0
    let frame = 0

    // The pointer dose: eases under the cursor and swells while it is over the
    // field, wetting a disc of cells open so a bridge can be drawn by hand.
    const cur = { x: -1, y: -1, tx: -1, ty: -1, amp: 0, tamp: 0 }

    // Seed a fresh lattice: every cell gets a fixed uniform threshold. Open-ness
    // is read against the live p, so no per-cell open flag is stored here.
    function seed() {
      val = new Float32Array(n)
      boost = new Float32Array(n)
      parent = new Int32Array(n)
      rank = new Uint8Array(n)
      root = new Int32Array(n)
      size = new Int32Array(n)
      const rng = mulberry32(0x5eed1 + cast * 0x9e3779b9)
      for (let i = 0; i < n; i++) val[i] = rng()
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      const w = Math.max(1, rect.width)
      const h = Math.max(1, rect.height)
      const nc = Math.min(MAXW, Math.max(24, Math.round(w / SCALE)))
      const nr = Math.min(MAXH, Math.max(16, Math.round(h / SCALE)))
      // The ResizeObserver fires immediately on observe() and on every size
      // change; only reallocate and reseed when the grid dimensions actually
      // change, so a layout jitter never wipes the lattice (the RO-first-fire
      // trap the Ising/Lenia notes warn about).
      if (nc === cols && nr === rows && val.length) return false
      cols = nc
      rows = nr
      n = cols * rows
      canvas!.width = cols
      canvas!.height = rows
      ctx!.imageSmoothingEnabled = false
      image = ctx!.createImageData(cols, rows)
      seed()
      return true
    }

    function find(x: number): number {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]]
        x = parent[x]
      }
      return x
    }
    function union(a: number, b: number) {
      const ra = find(a)
      const rb = find(b)
      if (ra === rb) return
      if (rank[ra] < rank[rb]) parent[ra] = rb
      else if (rank[ra] > rank[rb]) parent[rb] = ra
      else {
        parent[rb] = ra
        rank[ra]++
      }
    }

    // Report of the last solve, for the live region / readout.
    const stat = { spans: false, largestFrac: 0 }

    // One full solve at the given p: decide open cells (threshold + pointer
    // wetness), union neighbours right and down, resolve roots and sizes, mark
    // the cluster(s) that span top edge to bottom edge, then ink the field —
    // percolating cluster lime, the rest teal dimmed by how small it is.
    function solve(p: number) {
      if (!image) return
      // Reset union-find.
      for (let i = 0; i < n; i++) {
        parent[i] = i
        rank[i] = 0
        root[i] = -1
      }
      // Open test, reused as we go. open(i) === (val[i] < p + boost[i]).
      const openAt = (i: number) => val[i] < p + boost[i]

      for (let y = 0; y < rows; y++) {
        const yc = y * cols
        for (let x = 0; x < cols; x++) {
          const i = yc + x
          if (!openAt(i)) continue
          if (x + 1 < cols && openAt(i + 1)) union(i, i + 1)
          if (y + 1 < rows && openAt(i + cols)) union(i, i + cols)
        }
      }

      // Resolve each open cell's root and accumulate cluster sizes.
      size.fill(0)
      let largest = 0
      for (let i = 0; i < n; i++) {
        if (!openAt(i)) continue
        const r = find(i)
        root[i] = r
        const s = ++size[r]
        if (s > largest) largest = s
      }

      // Spanning roots: present on both the top row and the bottom row.
      const topRoots = new Set<number>()
      for (let x = 0; x < cols; x++) if (openAt(x)) topRoots.add(find(x))
      const spanning = new Set<number>()
      const base = (rows - 1) * cols
      for (let x = 0; x < cols; x++) {
        const i = base + x
        if (openAt(i)) {
          const r = find(i)
          if (topRoots.has(r)) spanning.add(r)
        }
      }
      stat.spans = spanning.size > 0
      stat.largestFrac = largest / n

      // Ink. Closed cells rest dark; open cells warm by cluster size into teal;
      // a cell in a spanning cluster flares lime — the backbone of the crossing.
      const data = image.data
      const br = 10
      const bg = 13
      const bb = 18 // dark rest
      const tr = 44
      const tg = 132
      const tb = 128 // teal
      const lr = 220
      const lg = 248
      const lb = 124 // lime
      const denom = Math.max(1, largest)
      for (let i = 0; i < n; i++) {
        let r: number
        let g: number
        let b: number
        const rt = root[i]
        if (rt < 0) {
          r = br
          g = bg
          b = bb
        } else if (spanning.has(rt)) {
          r = lr
          g = lg
          b = lb
        } else {
          // Teal, brightened by how large this cluster is relative to the
          // biggest — so merging clusters read brighter as the crossing nears.
          const t = 0.35 + 0.65 * Math.sqrt(size[rt] / denom)
          r = br + (tr - br) * t
          g = bg + (tg - bg) * t
          b = bb + (tb - bb) * t
        }
        const j = i * 4
        data[j] = r
        data[j + 1] = g
        data[j + 2] = b
        data[j + 3] = 255
      }
      ctx!.putImageData(image, 0, 0)
    }

    // Wet a disc of cells open under the pointer: raise their boost so their
    // threshold is crossed, decaying globally each frame so wetness dries back.
    function wet() {
      if (cur.amp < 0.01 || cur.x < 0) return
      const rect = canvas!.getBoundingClientRect()
      const px = (cur.x / rect.width) * cols
      const py = (cur.y / rect.height) * rows
      const rad = 6
      const rr = rad * 0.6 * (rad * 0.6)
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const d2 = dx * dx + dy * dy
          if (d2 > rad * rad) continue
          const x = Math.round(px) + dx
          const y = Math.round(py) + dy
          if (x < 0 || x >= cols || y < 0 || y >= rows) continue
          const add = cur.amp * 0.5 * Math.exp(-d2 / (2 * rr))
          const i = y * cols + x
          const nv = boost[i] + add
          boost[i] = nv > 0.6 ? 0.6 : nv
        }
      }
    }

    function decayBoost() {
      for (let i = 0; i < n; i++) boost[i] *= 0.92
    }

    function onMove(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      cur.tx = e.clientX - rect.left
      cur.ty = e.clientY - rect.top
      cur.tamp = 1
    }
    function onLeave() {
      cur.tamp = 0
    }

    resize()

    if (reduce) {
      // Compute once at the set density and draw still; no loop, no drift, no
      // pointer. boost stays zero, so this is clean geometric percolation.
      const render = () => {
        const p = P_MIN + densityRef.current * (P_MAX - P_MIN)
        solve(p)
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
      const set = P_MIN + densityRef.current * (P_MAX - P_MIN)
      const p = driftRef.current
        ? set + DRIFT_AMP * Math.sin((2 * Math.PI * frame) / DRIFT_PERIOD)
        : set
      cur.x += (cur.tx - cur.x) * 0.25
      cur.y += (cur.ty - cur.y) * 0.25
      cur.amp += (cur.tamp - cur.amp) * 0.1
      wet()
      solve(p < 0 ? 0 : p > 1 ? 1 : p)
      decayBoost()
      raf = requestAnimationFrame(tick)
    }

    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    const ro = new ResizeObserver(() => {
      resize()
    })
    ro.observe(canvas)
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      ro.disconnect()
    }
    // densityRef/driftRef carry live control values into the loop so the effect
    // never restarts on a slider tick; `cast` restarts it to reseed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, cast])

  return (
    <div className={`flex flex-col items-center gap-7 ${className}`}>
      <div className="relative w-full overflow-hidden rounded-3xl border border-white/10 bg-[#040404] shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9),inset_0_0_60px_rgba(0,0,0,0.6)]">
        <canvas
          ref={canvasRef}
          aria-hidden
          className="block h-[300px] w-full touch-none sm:h-[380px]"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      {/* Controls — real, labelled, keyboard-drivable. */}
      <div className="w-full max-w-[520px] space-y-4 rounded-3xl border border-white/10 bg-white/[0.02] p-5">
        <DensitySlider value={density} onChange={setDensity} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Drift</span>
          <button
            type="button"
            role="switch"
            aria-checked={drift}
            aria-label="Drift the density across the critical band so the crossing comes and goes"
            onClick={() => setDrift((v) => !v)}
            className={`relative h-7 w-12 rounded-full border transition-colors ${
              drift ? 'border-[#DCF87C]/60 bg-[#DCF87C]/20' : 'border-white/15 bg-white/[0.04]'
            }`}
          >
            <span
              aria-hidden
              className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all ${
                drift ? 'left-[calc(100%-1.375rem)] bg-[#DCF87C]' : 'left-0.5 bg-white/50'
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
          ? `Percolation, the geometric phase transition: cells of a square lattice are each filled with probability p, and the filled cells are joined into clusters. Computed once at ${name} and held still. Change the density to study a different p; the crossing appears only once p passes the critical value near ${P_C}.`
          : `Percolation: each cell of a square lattice is filled independently with probability p, and the filled cells are joined into clusters by a union-find pass. Below a sharp critical density near ${P_C} the filled cells stay in separate islands; above it one giant cluster spans the whole field edge to edge, lit in lime. Set the density, leave drift on so p breathes across the threshold and the crossing comes and goes, drag to wet a bridge of cells open by hand, or recast for a new lattice. Currently ${name}.`}
      </span>
    </div>
  )
}
