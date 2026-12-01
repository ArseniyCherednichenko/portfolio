import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

// Ising — the two-dimensional Ising model of ferromagnetism, run as a live
// Metropolis Monte Carlo field and, unlike every automaton beside it, a system
// with a temperature. Where the Game of Life, the Cyclic space and the Sandpile
// each run one fixed rule and let a pattern fall out, this field answers a
// single physical question — how does a magnet lose its magnetism as it heats? —
// and answers it by watching the thing happen.
//
// The setup is the simplest model in statistical physics that has a genuine
// phase transition. Every cell is an atomic spin pointing one of two ways, up
// (+1) or down (-1). A spin would rather point the same way as its four
// orthogonal neighbours — that is all the physics there is: the energy of a pair
// is lower when they agree. Left alone at zero temperature the whole lattice
// would line up into one giant domain, a permanent magnet. But temperature adds
// noise: the hotter it is, the more often a spin flips the "wrong" way against
// its neighbours, because thermal kicks occasionally pay the energy cost.
//
// The algorithm is Metropolis, 1953, the founding move of Monte Carlo. Visit a
// spin; work out dE, the energy it would cost to flip it (just 2·s·(sum of its
// four neighbours)); if flipping lowers the energy, always flip; if it raises
// the energy, still flip, but only with probability exp(-dE/T). So at low T the
// system greedily aligns and large domains freeze in; at high T the acceptance
// of costly flips is near one and the lattice boils into salt-and-pepper noise
// with no net magnetisation. Between them, at the exact critical temperature
// Tc = 2/ln(1+√2) ≈ 2.269 that Onsager solved in closed form in 1944, the model
// sits at a knife-edge: domains of every size at once, a self-similar fractal of
// up and down, correlations that reach clear across the lattice. That number is
// not tuned here — it is a property of the square lattice, and the field drifts
// its temperature slowly up and down through it so you watch order condense out
// of noise as it cools and dissolve back as it heats, over and over.
//
// The update is a checkerboard sweep: because a cell's four neighbours are all
// the opposite colour of the board, every even cell can be updated from the odd
// cells at once and then vice-versa, which is exact (no cell ever reads another
// mid-flip), deterministic under a seeded PRNG, and cache-friendly. One sweep a
// frame. The look matches the family: an up spin reads as a solid lime block
// and a down spin as a dim teal one, so the domains are legible at rest, and the
// domain walls — every cell with a disagreeing neighbour, the only places any
// energy lives — glow lime over the top, so a calm cold field shows a few bright
// filaments, Tc dissolves into lacework at every scale, and a hot field sparkles
// all over without ever washing to white. Press to stamp an aligned bubble (a nucleation
// seed that grows if it is cold, melts if it is hot); drag to stir in thermal
// noise. One canvas, one loop; spins one byte per cell painted to a grid-sized
// buffer the GPU smooths up, timing off the frame counter and every random
// choice from a seeded PRNG, so it never touches the wall clock. Decorative, so
// aria-hidden. Under prefers-reduced-motion the loop never starts — the field is
// run at a cold temperature until big domains lock in, and painted once.

const CELL = 7 // target px per grid cell before smoothing
const MAX_CELLS = 16000 // clamp the grid so a full sweep stays cheap
const TC = 2 / Math.log(1 + Math.SQRT2) // ≈ 2.269 — Onsager's critical point
const T_LOW = 1.2 // deeply ordered — big domains freeze in
const T_HIGH = 3.3 // well above Tc — salt-and-pepper noise
const T_PERIOD = 2600 // frames for one full cool→heat→cool cycle (~43s), slow
// enough that the cold half actually coarsens into large visible domains
const SWEEPS_PER_FRAME = 2 // Monte Carlo sweeps a frame — faster coarsening
const SETTLE = 600 // reduced-motion sweeps to lock cold domains in
const COLD = 1.3 // the fixed ordered temperature for the still

// A cool teal for a down spin; the accent lime carries an up spin and the
// flipping front. Kin to the Cyclic/Life/Sandpile fields so the family reads
// as one surface.
const TEAL = [54, 178, 170]

// mulberry32 — a tiny deterministic PRNG so the Metropolis acceptance and the
// seeded field never reach for Math.random on the hot path.
function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type IsingPhase = { t: number; phase: 'Ordered' | 'Critical' | 'Disordered'; mag: number }

export function Ising({
  className = '',
  accent = '220,248,124',
  onPhase,
}: {
  className?: string
  accent?: string
  /** Live readout of the current temperature, phase label, and net magnetisation
   * (0..1), so a chip under the canvas can name what the field is doing. */
  onPhase?: (info: IsingPhase) => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()
  // Keep the latest callback without re-running the effect (which would reseed
  // the whole field) when the parent re-renders.
  const onPhaseRef = useRef(onPhase)
  onPhaseRef.current = onPhase

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const [ar, ag, ab] = accent.split(',').map((n) => parseInt(n, 10))
    const [tr, tg, tb] = TEAL

    const dpr = Math.min(2, window.devicePixelRatio || 1)
    // Offscreen grid-sized buffer: the field renders at 1px/cell here, then the
    // main canvas scales it up smoothed so the domain walls bloom.
    const grid = document.createElement('canvas')
    const gctx = grid.getContext('2d')!

    let w = 0
    let h = 0
    let gw = 0
    let gh = 0
    let spin = new Int8Array(0) // +1 up, -1 down
    let img: ImageData | null = null
    let raf = 0
    let frame = 0
    const rand = mulberry32(0x1515a9c) // fixed seed → deterministic field

    let px = -1
    let py = -1
    let touching = false

    // Stamp an aligned bubble (all up) at grid (cx, cy): a nucleation seed. In a
    // cold field it grows; in a hot one it is eaten by noise within a few sweeps.
    function stampBubble(cx: number, cy: number, r: number) {
      const r2 = r * r
      const x0 = Math.floor(cx - r)
      const x1 = Math.ceil(cx + r)
      const y0 = Math.floor(cy - r)
      const y1 = Math.ceil(cy + r)
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx
          const dy = y - cy
          if (dx * dx + dy * dy > r2) continue
          const gx = ((x % gw) + gw) % gw
          const gy = ((y % gh) + gh) % gh
          const i = gy * gw + gx
          spin[i] = 1
        }
      }
    }

    // Stir raw thermal noise into a patch — random spins, a hot spot dropped by
    // hand that the surrounding field then has to re-anneal.
    function stir(cx: number, cy: number, r: number) {
      const r2 = r * r
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r2) continue
          const gx = ((Math.round(cx) + dx) % gw + gw) % gw
          const gy = ((Math.round(cy) + dy) % gh + gh) % gh
          const i = gy * gw + gx
          spin[i] = rand() < 0.5 ? 1 : -1
        }
      }
    }

    function stirAt(x: number, y: number, r: number) {
      stir((x / w) * gw, (y / h) * gh, r)
    }
    function stirLine(ax: number, ay: number, bx: number, by: number, r: number) {
      const dist = Math.hypot(bx - ax, by - ay)
      const steps = Math.max(1, Math.round((dist / w) * gw))
      for (let s = 0; s <= steps; s++) {
        const t = s / steps
        stirAt(ax + (bx - ax) * t, ay + (by - ay) * t, r)
      }
    }

    // Fit the canvas to its box and the grid to the canvas. Returns true only
    // when the grid dimensions actually changed, so the caller knows whether the
    // spin field was reallocated (and must be reseeded). Crucially, when the
    // grid count is unchanged this keeps the existing spins — a ResizeObserver
    // fires once the instant it starts observing, and reallocating to a fresh
    // zero array there would wipe the field into an absorbing dead state.
    function layout(): boolean {
      const rect = canvas!.getBoundingClientRect()
      w = Math.max(1, Math.floor(rect.width))
      h = Math.max(1, Math.floor(rect.height))
      canvas!.width = Math.floor(w * dpr)
      canvas!.height = Math.floor(h * dpr)
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)

      let cols = Math.max(32, Math.round(w / CELL))
      let rows = Math.max(32, Math.round(h / CELL))
      if (cols * rows > MAX_CELLS) {
        const s = Math.sqrt(MAX_CELLS / (cols * rows))
        cols = Math.max(32, Math.round(cols * s))
        rows = Math.max(32, Math.round(rows * s))
      }
      if (cols === gw && rows === gh && spin.length === cols * rows) return false
      gw = cols
      gh = rows
      grid.width = gw
      grid.height = gh
      spin = new Int8Array(gw * gh)
      img = gctx.createImageData(gw, gh)
      return true
    }

    // One Metropolis sweep at temperature T, on a torus, by checkerboard colour
    // so neighbours are never read mid-flip. The only costly flips are dE = 4
    // (one neighbour out of balance) and dE = 8 (fully surrounded), so the two
    // Boltzmann acceptance probabilities are computed once per sweep.
    function sweep(T: number) {
      const p4 = Math.exp(-4 / T) // accept a dE = 4 flip with this probability
      const p8 = Math.exp(-8 / T) // accept a dE = 8 flip with this probability
      for (let color = 0; color < 2; color++) {
        for (let y = 0; y < gh; y++) {
          const yUp = ((y - 1 + gh) % gh) * gw
          const yDn = ((y + 1) % gh) * gw
          const yMid = y * gw
          // start x so (x + y) is this colour, step by 2 across the row
          let x = (color ^ (y & 1)) & 1
          for (; x < gw; x += 2) {
            const xl = (x - 1 + gw) % gw
            const xr = (x + 1) % gw
            const i = yMid + x
            const s = spin[i]
            const sum = spin[yUp + x] + spin[yDn + x] + spin[yMid + xl] + spin[yMid + xr]
            // dE to flip = 2 · s · sum ∈ {-8,-4,0,4,8}. Flip on any dE ≤ 0; on a
            // positive dE flip only with the Boltzmann probability.
            const prod = s * sum // in {-4,-2,0,2,4}
            let flip: boolean
            if (prod <= 0) flip = true
            else if (prod === 2) flip = rand() < p4
            else flip = rand() < p8
            if (flip) spin[i] = -s as 1 | -1
          }
        }
      }
    }

    function render() {
      const data = img!.data
      // An up spin reads as a solid lime block and a down spin as a dim teal
      // one, so the domains are legible even at rest; then the domain walls —
      // every cell with a disagreeing neighbour, the only places any energy
      // lives — glow lime over the top, so a calm cold field shows a few bright
      // filaments, Tc dissolves into lacework at every scale, and a hot field
      // sparkles all over. The glow is lime-tinted rather than white, so even
      // full disorder reads as energetic lime noise and never washes out.
      for (let y = 0; y < gh; y++) {
        const yUp = ((y - 1 + gh) % gh) * gw
        const yDn = ((y + 1) % gh) * gw
        const yMid = y * gw
        for (let x = 0; x < gw; x++) {
          const xl = (x - 1 + gw) % gw
          const xr = (x + 1) % gw
          const i = yMid + x
          const s = spin[i]
          const up = s > 0
          // Full-strength hue; the translucency lives in the alpha channel
          // alone, so an up spin reads as a clear lime over the dark panel and a
          // down spin as a dim teal, without the two multiplying each other down.
          let r = up ? ar : tr
          let g = up ? ag : tg
          let b = up ? ab : tb
          let a = up ? 0.6 : 0.32
          // How many of the four neighbours disagree with this spin: 0 deep
          // inside a domain, up to 4 on an isolated flip.
          const diff =
            (spin[yUp + x] !== s ? 1 : 0) +
            (spin[yDn + x] !== s ? 1 : 0) +
            (spin[yMid + xl] !== s ? 1 : 0) +
            (spin[yMid + xr] !== s ? 1 : 0)
          if (diff) {
            // A domain-wall cell flares toward bright lime and turns opaque, so
            // the walls are the live, glowing lacework over the calm domains.
            const glow = diff / 4
            r = r + (ar - r) * glow
            g = g + (ag - g) * glow
            b = b + (ab - b) * glow
            a += glow * 0.3
          }
          const p = i * 4
          data[p] = r
          data[p + 1] = g
          data[p + 2] = b
          data[p + 3] = Math.round((a > 1 ? 1 : a) * 255)
        }
      }
      gctx.putImageData(img!, 0, 0)
      ctx!.imageSmoothingEnabled = true
      ctx!.clearRect(0, 0, w, h)
      ctx!.drawImage(grid, 0, 0, gw, gh, 0, 0, w, h)
    }

    // Report the temperature, a phase label, and the net magnetisation |M|/N so
    // the chip under the canvas can name what the field is doing — mag near 1 is
    // a single frozen domain, near 0 is disordered noise.
    function report(T: number) {
      const cb = onPhaseRef.current
      if (!cb) return
      let m = 0
      const n = spin.length
      for (let i = 0; i < n; i++) m += spin[i]
      const mag = Math.abs(m) / n
      const phase: IsingPhase['phase'] =
        T < TC - 0.22 ? 'Ordered' : T > TC + 0.22 ? 'Disordered' : 'Critical'
      cb({ t: T, phase, mag })
    }

    // Seed a hot, disordered field so the first thing you watch is order
    // condensing out of noise as the temperature falls toward Tc.
    function seedField() {
      for (let i = 0; i < spin.length; i++) spin[i] = rand() < 0.5 ? 1 : -1
    }

    layout()
    seedField()

    if (reduce) {
      // A cold still: anneal at a low temperature until big domains lock in,
      // paint once, report the phase once, and re-anneal on resize.
      const settle = () => {
        for (let s = 0; s < SETTLE; s++) sweep(COLD)
        render()
        report(COLD)
      }
      settle()
      const ro = new ResizeObserver(() => {
        if (layout()) {
          seedField()
          settle()
        }
      })
      ro.observe(canvas)
      return () => ro.disconnect()
    }

    const T_MID = (T_LOW + T_HIGH) / 2
    const T_SWING = (T_HIGH - T_LOW) / 2
    function tick() {
      frame++
      // The temperature breathes slowly between a deeply ordered low and a
      // noisy high, crossing the critical point both ways, so order condenses
      // out of noise as it cools and dissolves as it heats, over and over.
      const T = T_MID - T_SWING * Math.cos((frame / T_PERIOD) * Math.PI * 2)
      for (let s = 0; s < SWEEPS_PER_FRAME; s++) sweep(T)
      render()
      if (frame % 10 === 0) report(T)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    function toLocal(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      return { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }
    function onMove(e: PointerEvent) {
      const { x, y } = toLocal(e)
      if (touching && px >= 0) stirLine(px, py, x, y, 2)
      px = x
      py = y
    }
    function onDown(e: PointerEvent) {
      const { x, y } = toLocal(e)
      touching = true
      px = x
      py = y
      stampBubble((x / w) * gw, (y / h) * gh, Math.min(gw, gh) * 0.1)
    }
    function onUp() {
      touching = false
    }
    function onLeave() {
      px = -1
      py = -1
      touching = false
    }
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointerleave', onLeave)

    const ro = new ResizeObserver(() => {
      if (layout()) seedField()
    })
    ro.observe(canvas)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
    }
  }, [reduce, accent])

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`h-full w-full cursor-pointer touch-none ${className}`}
    />
  )
}
