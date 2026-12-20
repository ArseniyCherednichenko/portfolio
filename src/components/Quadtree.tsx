import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

// Quadtree — the first spatial DATA STRUCTURE on the shelf. The physics toys
// beside it move points; the fractals draw them; this one ORGANISES them. A
// cloud of points drifts across the field, and every single frame the space is
// re-partitioned around wherever they happen to be: the whole field is one box,
// and any box holding more than a handful of points splits into four, each
// quarter splitting again by the same rule, until no box holds more than the
// capacity. The result is the structure that makes spatial work fast — collision
// checks, nearest-neighbour lookups, the Barnes–Hut gravity that the three-body
// toy would need to scale — because the tree already knows which points are near
// which, without ever comparing all pairs.
//
// The point of a quadtree is legible the moment you watch it rebuild: detail
// goes where the points are. Empty stretches of field stay a single large box;
// a tight knot of points shatters into a fine mosaic of tiny ones. The boxes are
// drawn depth-tinted — shallow divisions in dim teal, the deepest in bright lime
// — so the tree's shape reads straight off the field as a contour of density.
//
// Two ways to drive it, one switch apart:
//   • QUERY (default): the pointer is a range query. A box tracks your cursor,
//     the tree is walked to answer "which points fall inside?", and only the
//     nodes whose bounds overlap the query are visited — lit bright — while the
//     rest are pruned and dimmed. The points inside flare lime. This is the whole
//     reason the structure exists, shown live: the search touches a handful of
//     nodes, never the whole cloud, and the readout names how few.
//   • PULL: the pointer becomes an attractor. Points gather under your cursor,
//     the local density climbs, and you watch the tree subdivide deeper and
//     deeper right where you point — detail blooming under your hand.
//
// Honest, two ways. The tree is a real quadtree built top-down every frame with
// a non-allocating bump allocator and an in-place four-way partition of a shared
// index array (no per-frame garbage); the range query is a real recursive walk
// that prunes on bounds. Points are seeded from a fixed mulberry32 so a cast is
// the same every load. The Capacity dial sets how many points a box may hold
// before it splits — turn it down and the same cloud grows a far deeper tree.
// Under reduced motion the cloud is seeded once and the tree drawn still, no loop
// and no pointer — the subdivision itself is the thing to see. The canvas is
// decorative and aria-hidden; a live region names what it is doing.

interface QuadtreeProps {
  className?: string
}

// Leaf capacity bounds the Capacity dial rides (points per box before it splits).
const CAP_MIN = 1
const CAP_MAX = 8
// Hard recursion floor, so a knot of near-coincident points can never spin the
// build into runaway depth; the deepest tint maps to this.
const MAX_DEPTH = 8
// Half-size of the range-query box, in CSS pixels.
const QUERY_HALF = 64

// Deterministic PRNG, so a cast seeds the same cloud every load and the loop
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

// A small hand-built ARIA slider for the capacity, modelled on the family's
// others: a focusable track, arrow keys stepping the value, pointer drag,
// Home/End. Integer-valued across [CAP_MIN, CAP_MAX].
function CapacitySlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const pct = ((value - CAP_MIN) / (CAP_MAX - CAP_MIN)) * 100

  const setFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current
      if (!track) return
      const rect = track.getBoundingClientRect()
      const frac = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
      onChange(CAP_MIN + Math.round(frac * (CAP_MAX - CAP_MIN)))
    },
    [onChange],
  )

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault()
      onChange(Math.max(CAP_MIN, value - 1))
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault()
      onChange(Math.min(CAP_MAX, value + 1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      onChange(CAP_MIN)
    } else if (e.key === 'End') {
      e.preventDefault()
      onChange(CAP_MAX)
    }
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Capacity</span>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Points per box before it splits"
        aria-valuemin={CAP_MIN}
        aria-valuemax={CAP_MAX}
        aria-valuenow={value}
        aria-valuetext={`${value} point${value === 1 ? '' : 's'} per box`}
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
      <span className="w-6 shrink-0 text-right font-mono text-sm tabular-nums text-white/70">{value}</span>
    </div>
  )
}

export function Quadtree({ className = '' }: QuadtreeProps) {
  const reduce = useReducedMotion()
  const id = useId()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [capacity, setCapacity] = useState(2)
  const [pull, setPull] = useState(false)
  // A monotonically increasing token so Recast reseeds even when nothing else
  // changed.
  const [cast, setCast] = useState(0)
  // Live readout of the last build/query, surfaced in the caption + live region.
  const [stat, setStat] = useState({ depth: 0, nodes: 0, found: 0, visited: 0 })

  // Keep the live values the loop reads in refs so the animation effect does not
  // restart on every control tick.
  const capacityRef = useRef(capacity)
  capacityRef.current = capacity
  const pullRef = useRef(pull)
  pullRef.current = pull

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Field size in CSS pixels; points and tree live in this space.
    let W = 0
    let H = 0
    let dpr = 1
    // The drifting cloud: position, velocity, and a per-point phase for a gentle
    // steering wobble. All reused across frames so a steady loop never allocates.
    let N = 0
    let px = new Float32Array(0)
    let py = new Float32Array(0)
    let vx = new Float32Array(0)
    let vy = new Float32Array(0)
    let ph = new Float32Array(0)
    // Shared index array, partitioned in place as the tree is built; a leaf owns
    // a contiguous slice [start, start+count) of it.
    let order = new Int32Array(0)
    let scratch = new Int32Array(0)

    // The node arena — flat arrays, bump-allocated per frame. Bounds as a box,
    // depth, and either four child indices (internal) or a slice of `order`
    // (leaf). Generously sized and guarded so the build can never overflow it.
    let maxNodes = 0
    let nx0 = new Float32Array(0)
    let ny0 = new Float32Array(0)
    let nx1 = new Float32Array(0)
    let ny1 = new Float32Array(0)
    let ndepth = new Uint8Array(0)
    let nleaf = new Uint8Array(0)
    let nchild = new Int32Array(0) // maxNodes * 4
    let nstart = new Int32Array(0)
    let ncount = new Int32Array(0)
    let nvisited = new Uint8Array(0) // per-frame: touched by the range query
    let hit = new Uint8Array(0) // per-point: inside the query box
    let nodeCount = 0
    let maxDepthSeen = 0

    let raf = 0
    let frame = 0

    // The pointer: an eased position and an amplitude that swells while it is
    // over the field and decays when it leaves, so the query box and the pull
    // fade in and out rather than snapping.
    const cur = { x: -1, y: -1, tx: -1, ty: -1, amp: 0, tamp: 0 }

    function seed() {
      const rng = mulberry32(0x9e21 + cast * 0x9e3779b9)
      for (let i = 0; i < N; i++) {
        px[i] = rng() * W
        py[i] = rng() * H
        const sp = 0.25 + rng() * 0.45
        const a = rng() * Math.PI * 2
        vx[i] = Math.cos(a) * sp
        vy[i] = Math.sin(a) * sp
        ph[i] = rng() * Math.PI * 2
      }
    }

    function allocArena() {
      // Each split adds four children and the splits are bounded by the point
      // count and the depth floor; this ceiling is generous and cheap.
      maxNodes = Math.max(256, N * 4 + 64)
      nx0 = new Float32Array(maxNodes)
      ny0 = new Float32Array(maxNodes)
      nx1 = new Float32Array(maxNodes)
      ny1 = new Float32Array(maxNodes)
      ndepth = new Uint8Array(maxNodes)
      nleaf = new Uint8Array(maxNodes)
      nchild = new Int32Array(maxNodes * 4)
      nstart = new Int32Array(maxNodes)
      ncount = new Int32Array(maxNodes)
      nvisited = new Uint8Array(maxNodes)
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      const w = Math.max(1, Math.round(rect.width))
      const h = Math.max(1, Math.round(rect.height))
      dpr = Math.min(2, window.devicePixelRatio || 1)
      const bw = Math.round(w * dpr)
      const bh = Math.round(h * dpr)
      // The ResizeObserver fires immediately on observe() and on every change;
      // only reallocate + reseed when the CSS size actually changes, so a layout
      // jitter never wipes the cloud (the RO-first-fire trap).
      if (w === W && h === H && px.length) return false
      W = w
      H = h
      canvas!.width = bw
      canvas!.height = bh
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Point count scales with area, so a wider field is not sparser; clamped so
      // the build stays cheap and the picture stays readable.
      N = Math.min(440, Math.max(140, Math.round((W * H) / 1700)))
      px = new Float32Array(N)
      py = new Float32Array(N)
      vx = new Float32Array(N)
      vy = new Float32Array(N)
      ph = new Float32Array(N)
      order = new Int32Array(N)
      scratch = new Int32Array(N)
      hit = new Uint8Array(N)
      allocArena()
      seed()
      return true
    }

    // Allocate one node, set its bounds and depth. Returns its index, or -1 if
    // the arena is full (the build then treats the parent as a leaf).
    function newNode(x0: number, y0: number, x1: number, y1: number, depth: number): number {
      if (nodeCount >= maxNodes) return -1
      const i = nodeCount++
      nx0[i] = x0
      ny0[i] = y0
      nx1[i] = x1
      ny1[i] = y1
      ndepth[i] = depth
      nvisited[i] = 0
      if (depth > maxDepthSeen) maxDepthSeen = depth
      return i
    }

    // Build the subtree over order[lo, hi) within the given bounds. Splits when
    // the slice exceeds capacity and depth allows, partitioning the slice in
    // place into its four quadrants (counting sort via `scratch`) and recursing.
    function build(lo: number, hi: number, x0: number, y0: number, x1: number, y1: number, depth: number): number {
      const self = newNode(x0, y0, x1, y1, depth)
      if (self < 0) return -1
      const count = hi - lo
      if (count <= capacityRef.current || depth >= MAX_DEPTH) {
        nleaf[self] = 1
        nstart[self] = lo
        ncount[self] = count
        nchild[self * 4] = -1
        return self
      }
      const mx = (x0 + x1) * 0.5
      const my = (y0 + y1) * 0.5
      // Quadrant order: 0=NW, 1=NE, 2=SW, 3=SE.
      const c0 = { a: 0, b: 0, c: 0, d: 0 }
      for (let k = lo; k < hi; k++) {
        const pi = order[k]
        const q = (px[pi] >= mx ? 1 : 0) + (py[pi] >= my ? 2 : 0)
        if (q === 0) c0.a++
        else if (q === 1) c0.b++
        else if (q === 2) c0.c++
        else c0.d++
      }
      const s0 = lo
      const s1 = s0 + c0.a
      const s2 = s1 + c0.b
      const s3 = s2 + c0.c
      let w0 = s0
      let w1 = s1
      let w2 = s2
      let w3 = s3
      for (let k = lo; k < hi; k++) {
        const pi = order[k]
        const q = (px[pi] >= mx ? 1 : 0) + (py[pi] >= my ? 2 : 0)
        if (q === 0) scratch[w0++] = pi
        else if (q === 1) scratch[w1++] = pi
        else if (q === 2) scratch[w2++] = pi
        else scratch[w3++] = pi
      }
      for (let k = lo; k < hi; k++) order[k] = scratch[k]
      nleaf[self] = 0
      // Always four children, so the quartering reads as a quadtree; a quadrant
      // with no points simply becomes an empty leaf.
      nchild[self * 4] = build(s0, s1, x0, y0, mx, my, depth + 1)
      nchild[self * 4 + 1] = build(s1, s2, mx, y0, x1, my, depth + 1)
      nchild[self * 4 + 2] = build(s2, s3, x0, my, mx, y1, depth + 1)
      nchild[self * 4 + 3] = build(s3, hi, mx, my, x1, y1, depth + 1)
      return self
    }

    // Recursive range query: prune any node whose bounds miss the box, mark the
    // rest visited, and flag the points of visited leaves that fall inside. Fills
    // `found` and counts how many nodes were touched.
    const q = { x0: 0, y0: 0, x1: 0, y1: 0, found: 0, visited: 0 }
    function query(node: number) {
      if (node < 0) return
      // Bounds vs query box — reject on no overlap (this is the pruning).
      if (nx1[node] < q.x0 || nx0[node] > q.x1 || ny1[node] < q.y0 || ny0[node] > q.y1) return
      nvisited[node] = 1
      q.visited++
      if (nleaf[node]) {
        const s = nstart[node]
        const e = s + ncount[node]
        for (let k = s; k < e; k++) {
          const pi = order[k]
          if (px[pi] >= q.x0 && px[pi] <= q.x1 && py[pi] >= q.y0 && py[pi] <= q.y1) {
            hit[pi] = 1
            q.found++
          }
        }
        return
      }
      query(nchild[node * 4])
      query(nchild[node * 4 + 1])
      query(nchild[node * 4 + 2])
      query(nchild[node * 4 + 3])
    }

    function rebuild(): number {
      nodeCount = 0
      maxDepthSeen = 0
      for (let i = 0; i < N; i++) order[i] = i
      return build(0, N, 0, 0, W, H, 0)
    }

    // Draw the whole tree and cloud. `queryActive` lights the visited nodes and
    // hit points; otherwise every box is tinted purely by its depth. Reads the
    // node arena directly (nodeCount boxes), so it needs no root handle.
    function render(queryActive: boolean) {
      ctx!.clearRect(0, 0, W, H)
      // Boxes, depth-tinted teal -> lime. A visited node (range query) is lifted
      // to a brighter lime so the search's footprint stands out from the cloud.
      ctx!.lineWidth = 1
      for (let i = 0; i < nodeCount; i++) {
        const t = Math.min(1, ndepth[i] / MAX_DEPTH)
        const r = Math.round(44 + (220 - 44) * t)
        const g = Math.round(132 + (248 - 132) * t)
        const b = Math.round(128 + (124 - 128) * t)
        let alpha = 0.1 + 0.28 * t
        if (queryActive) {
          if (nvisited[i]) alpha = 0.5 + 0.4 * t
          else alpha *= 0.4
        }
        ctx!.strokeStyle = `rgba(${queryActive && nvisited[i] ? 220 : r},${
          queryActive && nvisited[i] ? 248 : g
        },${queryActive && nvisited[i] ? 124 : b},${alpha})`
        // Inset by half a pixel so adjacent boxes do not double their shared edge
        // into a brighter seam.
        ctx!.strokeRect(nx0[i] + 0.5, ny0[i] + 0.5, Math.max(0, nx1[i] - nx0[i] - 1), Math.max(0, ny1[i] - ny0[i] - 1))
      }
      // Points. A hit point flares lime and larger; the rest rest in calm teal.
      for (let i = 0; i < N; i++) {
        if (queryActive && hit[i]) {
          ctx!.fillStyle = 'rgba(220,248,124,0.95)'
          ctx!.beginPath()
          ctx!.arc(px[i], py[i], 2.4, 0, Math.PI * 2)
          ctx!.fill()
        } else {
          ctx!.fillStyle = 'rgba(120,200,190,0.7)'
          ctx!.beginPath()
          ctx!.arc(px[i], py[i], 1.3, 0, Math.PI * 2)
          ctx!.fill()
        }
      }
      // The query box itself, drawn last so it sits over everything.
      if (queryActive) {
        ctx!.strokeStyle = 'rgba(220,248,124,0.85)'
        ctx!.lineWidth = 1.5
        ctx!.strokeRect(q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0)
      }
    }

    resize()

    // A light throttle on the React state sync so the readout updates a few times
    // a second rather than every frame.
    let lastStat = 0
    function pushStat(found: number, visited: number) {
      const now = frame
      if (now - lastStat < 12) return
      lastStat = now
      setStat({ depth: maxDepthSeen, nodes: nodeCount, found, visited })
    }

    if (reduce) {
      // Seed once, build once, draw the subdivision still — no loop, no pointer.
      rebuild()
      render(false)
      setStat({ depth: maxDepthSeen, nodes: nodeCount, found: 0, visited: 0 })
      const ro = new ResizeObserver(() => {
        if (resize()) {
          rebuild()
          render(false)
          setStat({ depth: maxDepthSeen, nodes: nodeCount, found: 0, visited: 0 })
        }
      })
      ro.observe(canvas)
      return () => ro.disconnect()
    }

    function step() {
      frame++
      const pulling = pullRef.current
      cur.x += (cur.tx - cur.x) * 0.2
      cur.y += (cur.ty - cur.y) * 0.2
      cur.amp += (cur.tamp - cur.amp) * 0.08
      const active = cur.amp > 0.02 && cur.x >= 0

      // Drift: integrate, nudge with a slow per-point wobble, and bounce off the
      // walls. Pull adds a gentle acceleration toward the eased cursor.
      for (let i = 0; i < N; i++) {
        vx[i] += 0.015 * Math.sin(frame * 0.01 + ph[i])
        vy[i] += 0.015 * Math.cos(frame * 0.012 + ph[i] * 1.3)
        if (pulling && active) {
          const dx = cur.x - px[i]
          const dy = cur.y - py[i]
          const d2 = dx * dx + dy * dy + 40
          const f = (cur.amp * 22) / d2
          vx[i] += dx * f
          vy[i] += dy * f
        }
        // Damping keeps speeds bounded whether or not a force was applied.
        vx[i] *= 0.96
        vy[i] *= 0.96
        px[i] += vx[i]
        py[i] += vy[i]
        if (px[i] < 0) {
          px[i] = 0
          vx[i] = Math.abs(vx[i])
        } else if (px[i] > W) {
          px[i] = W
          vx[i] = -Math.abs(vx[i])
        }
        if (py[i] < 0) {
          py[i] = 0
          vy[i] = Math.abs(vy[i])
        } else if (py[i] > H) {
          py[i] = H
          vy[i] = -Math.abs(vy[i])
        }
      }

      const root = rebuild()

      // Range query runs whenever the pointer is present and we are NOT pulling,
      // so the two modes never fight over the pointer's meaning.
      const queryActive = active && !pulling
      if (queryActive) {
        hit.fill(0)
        q.x0 = Math.max(0, cur.x - QUERY_HALF)
        q.y0 = Math.max(0, cur.y - QUERY_HALF)
        q.x1 = Math.min(W, cur.x + QUERY_HALF)
        q.y1 = Math.min(H, cur.y + QUERY_HALF)
        q.found = 0
        q.visited = 0
        query(root)
        pushStat(q.found, q.visited)
      } else {
        pushStat(0, 0)
      }

      render(queryActive)
      raf = requestAnimationFrame(step)
    }

    function onMove(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      cur.tx = e.clientX - rect.left
      cur.ty = e.clientY - rect.top
      if (cur.x < 0) {
        cur.x = cur.tx
        cur.y = cur.ty
      }
      cur.tamp = 1
    }
    function onLeave() {
      cur.tamp = 0
    }

    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    const ro = new ResizeObserver(() => {
      resize()
    })
    ro.observe(canvas)
    raf = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      ro.disconnect()
    }
    // capacityRef/pullRef carry live control values into the loop so the effect
    // never restarts on a control tick; `cast` restarts it to reseed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, cast])

  return (
    <div className={`flex flex-col items-center gap-7 ${className}`}>
      <div className="relative w-full overflow-hidden rounded-3xl border border-white/10 bg-[#040404] shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9),inset_0_0_60px_rgba(0,0,0,0.6)]">
        <canvas ref={canvasRef} aria-hidden className="block h-[320px] w-full touch-none sm:h-[400px]" />
      </div>

      {/* Controls — real, labelled, keyboard-drivable. */}
      <div className="w-full max-w-[520px] space-y-4 rounded-3xl border border-white/10 bg-white/[0.02] p-5">
        <CapacitySlider value={capacity} onChange={setCapacity} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">
            {pull ? 'Pull' : 'Query'}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={pull}
            aria-label="Pull mode: the pointer attracts points instead of querying a box around them"
            onClick={() => setPull((v) => !v)}
            className={`relative h-7 w-12 rounded-full border transition-colors ${
              pull ? 'border-[#DCF87C]/60 bg-[#DCF87C]/20' : 'border-white/15 bg-white/[0.04]'
            }`}
          >
            <span
              aria-hidden
              className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all ${
                pull ? 'left-[calc(100%-1.375rem)] bg-[#DCF87C]' : 'left-0.5 bg-white/50'
              }`}
            />
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="max-w-[17rem] text-xs leading-snug text-white/40">
            {pull ? (
              <>
                Pointer pulls points together &mdash;{' '}
                <span className="text-white/70">{stat.nodes} boxes</span>, depth{' '}
                <span className="text-white/70">{stat.depth}</span>.
              </>
            ) : stat.visited > 0 ? (
              <>
                Found <span className="text-[#DCF87C]">{stat.found}</span> in the box, visiting{' '}
                <span className="text-white/70">{stat.visited}</span> of {stat.nodes} boxes.
              </>
            ) : (
              <>
                <span className="text-white/70">{stat.nodes} boxes</span>, depth{' '}
                <span className="text-white/70">{stat.depth}</span>. Hover to query.
              </>
            )}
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
          ? `A quadtree: a cloud of points on a field, with the space recursively divided into four so that no box holds more than ${capacity} point${capacity === 1 ? '' : 's'}. Detail goes where the points are — empty stretches stay one large box, dense knots shatter into fine ones. Computed once and held still; lower the capacity for a deeper tree.`
          : pull
            ? `Pull mode: the pointer attracts the drifting points, so density gathers under your cursor and the quadtree subdivides deeper right where you point. Currently ${stat.nodes} boxes, ${stat.depth} levels deep. Turn the switch to Query to make the pointer a range search instead.`
            : `A quadtree over a drifting cloud of points, rebuilt every frame so that no box holds more than ${capacity} point${capacity === 1 ? '' : 's'}; detail follows the density. The pointer is a range query — the tree is walked to find the points inside a box around your cursor, visiting only the boxes that overlap it and pruning the rest, so the search touches a handful of boxes rather than the whole cloud. Lower the capacity for a deeper tree, switch to Pull to herd the points, or recast for a new cloud.`}
      </span>
    </div>
  )
}
