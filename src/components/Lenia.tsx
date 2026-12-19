import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

// Lenia — the continuous cellular automaton, the one whole kind of life the
// shelf's automata were missing. Conway's Life and its neighbours here — the
// elementary rules, the cyclic field, Langton's ant — all live on a hard grid:
// a cell is on or off, a step is a tick, a neighbour is one of eight. Lenia
// (Bert Chan, 2018) dissolves all three of those edges at once. The state is a
// real number between nought and one, not a bit; the step is a small slice of
// continuous time, not a tick; and a cell's neighbourhood is a smooth ring that
// reaches several cells out, weighted by distance. Out of that smoothness it
// grows something the discrete automata never quite manage: soft, rounded,
// self-maintaining blobs — "solitons" — that hold their shape, divide, drift,
// and heal, the closest a cellular automaton comes to looking alive.
//
// The whole engine is two functions. A fixed ring KERNEL says how much each
// neighbour within reach counts — a Gaussian shell peaking half-way out, so a
// cell feels an annulus around it, not a disc. Convolving the field with that
// kernel gives every cell a smooth neighbourhood reading U. Then a bell-shaped
// GROWTH map turns U into a change: if the neighbourhood sits right at the
// sweet spot mu the cell is fed and grows, too empty or too crowded and it
// starves and fades. One update is A = clamp(A + dt * growth(U)), run forward a
// slice of time at a step. That is all of it — no special-cased births or
// deaths, no table of rules; the lifelike behaviour is entirely emergent from
// a ring and a bell.
//
// Left alone a Lenia field relaxes into a standing lattice of solitons, so to
// keep it breathing this one slowly DRIFTS the growth centre mu back and forth
// across a narrow climate band: the field is never quite at rest, forever
// loosening and re-knitting as the sweet spot shifts, the same trick the Ising
// magnet uses with temperature. The Growth dial sets that climate — low for a
// sparse scatter of cells, high for a crowded mesh — and Drift can be switched
// off to let the field settle and hold. Everything is seeded from a fixed
// mulberry32, never Math.random or the wall clock, so a cast seeds the same
// world every load and Recast reseeds for a new one. The sim runs on a
// downscaled float grid wrapped toroidally (so the life is seamless at the
// edges), double-buffered in flat Float32Arrays off the React render path, and
// drawn once into a small ImageData the browser scales up — which gives the
// soft biological edges for free. A cell is inked by how full it is, a dark
// rest warming through teal to a bright lime wherever it is actively growing,
// so the living front reads straight off the field. Drag across it and your
// pointer sows a soft dose of matter, so new solitons bloom and self-organise
// in your wake. Under reduced motion the field is run forward to a settled
// lattice and drawn a single time — no loop, no drift, no pointer. The canvas
// is decorative and aria-hidden; a live region names what it is doing.

interface LeniaProps {
  className?: string
}

// Growth centre band (mu). The field stays alive across roughly 0.12..0.19;
// the slider rides a slightly tighter band so neither extreme starves or floods.
const MU_MIN = 0.13
const MU_MAX = 0.18
// Fixed growth width (how forgiving the sweet spot is) and time step. Chosen so
// the field forms distinct, mobile solitons rather than a flat wash or a freeze.
const SIGMA = 0.028
const DT = 0.12
// Kernel reach, in cells. The ring peaks half-way out with this spread.
const KERNEL_R = 8
const SHELL_MU = 0.5
const SHELL_SIGMA = 0.15
// Drift: mu breathes this far either side of the set climate, this slowly (in
// frames ~ a 24s round trip at 60fps), so the lattice never fully settles.
const DRIFT_AMP = 0.013
const DRIFT_PERIOD = 1450
// CSS pixels per simulation cell — larger is coarser and much cheaper. The
// ImageData is drawn at grid resolution and scaled up by the canvas box.
const SCALE = 7
const MAXW = 200
const MAXH = 110

// Deterministic PRNG, so a cast seeds the same world every load and the loop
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

// The character of the field the current climate grows, named plainly for the
// live region and the readout.
function climateName(mu: number): string {
  const t = (mu - MU_MIN) / (MU_MAX - MU_MIN)
  if (t < 0.25) return 'a sparse scatter of cells'
  if (t < 0.55) return 'a loose colony'
  if (t < 0.8) return 'a crowded mesh'
  return 'a dense living field'
}

// A small hand-built ARIA slider, modelled on the family's others: a focusable
// track, arrow keys stepping the value, pointer drag, Home/End.
function GrowthSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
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
      <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Growth</span>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Growth climate"
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={value}
        aria-valuetext={climateName(MU_MIN + value * (MU_MAX - MU_MIN))}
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

export function Lenia({ className = '' }: LeniaProps) {
  const reduce = useReducedMotion()
  const id = useId()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Slider 0..1 maps linearly onto the mu climate band.
  const [growth, setGrowth] = useState(0.5)
  const [drift, setDrift] = useState(true)
  // A monotonically increasing token so Recast reseeds even when nothing else
  // changed.
  const [cast, setCast] = useState(0)

  const climateMu = MU_MIN + growth * (MU_MAX - MU_MIN)
  const name = climateName(climateMu)

  // Keep the live values the loop reads in refs so the animation effect does not
  // restart on every slider tick.
  const growthRef = useRef(growth)
  growthRef.current = growth
  const driftRef = useRef(drift)
  driftRef.current = drift

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Precompute the ring kernel once: offsets within KERNEL_R whose weight is a
    // Gaussian shell at r/R centred on SHELL_MU, normalised so the weights sum to
    // one. R is in cells and fixed, so the kernel never changes on resize.
    const kox: number[] = []
    const koy: number[] = []
    const kw: number[] = []
    let ksum = 0
    for (let dy = -KERNEL_R; dy <= KERNEL_R; dy++) {
      for (let dx = -KERNEL_R; dx <= KERNEL_R; dx++) {
        const r = Math.sqrt(dx * dx + dy * dy) / KERNEL_R
        if (r > 0 && r <= 1) {
          const w = Math.exp(-((r - SHELL_MU) * (r - SHELL_MU)) / (2 * SHELL_SIGMA * SHELL_SIGMA))
          kox.push(dx)
          koy.push(dy)
          kw.push(w)
          ksum += w
        }
      }
    }
    for (let k = 0; k < kw.length; k++) kw[k] /= ksum
    const klen = kw.length

    let cols = 0
    let rows = 0
    let A = new Float32Array(0)
    let A2 = new Float32Array(0)
    // Per-cell growth rate from the last step, for the living-front colour.
    let gRate = new Float32Array(0)
    let image: ImageData | null = null
    let raf = 0
    let frame = 0

    // The pointer dose: eases under the cursor and swells while it is over the
    // field, sowing soft matter so new solitons bloom there.
    const cur = { x: -1, y: -1, tx: -1, ty: -1, amp: 0, tamp: 0 }

    // Seed a fresh field with a handful of smooth Gaussian blobs — Lenia needs
    // smooth continuous initial conditions, not white noise, or it dies on the
    // first step. Deterministic from a seeded generator.
    function seed() {
      const n = cols * rows
      A = new Float32Array(n)
      A2 = new Float32Array(n)
      gRate = new Float32Array(n)
      const rng = mulberry32(0x5eed1 + cast * 0x9e3779b9)
      const blobs = Math.max(5, Math.round((cols * rows) / 1400))
      for (let b = 0; b < blobs; b++) {
        const cx = rng() * cols
        const cy = rng() * rows
        const rad = KERNEL_R * (0.5 + rng() * 0.7)
        const amp = 0.55 + rng() * 0.45
        const rr = (rad / 2) * (rad / 2)
        const ri = Math.ceil(rad)
        for (let dy = -ri; dy <= ri; dy++) {
          for (let dx = -ri; dx <= ri; dx++) {
            const x = (Math.round(cx) + dx + cols) % cols
            const y = (Math.round(cy) + dy + rows) % rows
            const v = amp * Math.exp(-(dx * dx + dy * dy) / (2 * rr))
            const i = y * cols + x
            const nv = A[i] + v
            A[i] = nv > 1 ? 1 : nv
          }
        }
      }
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      const w = Math.max(1, rect.width)
      const h = Math.max(1, rect.height)
      const nc = Math.min(MAXW, Math.max(24, Math.round(w / SCALE)))
      const nr = Math.min(MAXH, Math.max(16, Math.round(h / SCALE)))
      // The ResizeObserver fires immediately on observe() and on every size
      // change; only reallocate and reseed when the grid dimensions actually
      // change, so a layout jitter never wipes a living field (the trap the
      // Ising/Helicorder notes warn about).
      if (nc === cols && nr === rows && A.length) return false
      cols = nc
      rows = nr
      canvas!.width = cols
      canvas!.height = rows
      ctx!.imageSmoothingEnabled = true
      image = ctx!.createImageData(cols, rows)
      seed()
      return true
    }

    // One Lenia update over the whole grid: convolve with the ring kernel to get
    // each cell's neighbourhood reading U, map it through the bell growth, and
    // step the field. Toroidal neighbours keep the life seamless at the edges.
    function step(mu: number) {
      const w = cols
      const hh = rows
      const twoSig2 = 2 * SIGMA * SIGMA
      for (let y = 0; y < hh; y++) {
        const yc = y * w
        for (let x = 0; x < w; x++) {
          let u = 0
          for (let k = 0; k < klen; k++) {
            let xx = x + kox[k]
            if (xx < 0) xx += w
            else if (xx >= w) xx -= w
            let yy = y + koy[k]
            if (yy < 0) yy += hh
            else if (yy >= hh) yy -= hh
            u += A[yy * w + xx] * kw[k]
          }
          const g = 2 * Math.exp(-((u - mu) * (u - mu)) / twoSig2) - 1
          const i = yc + x
          const prev = A[i]
          let v = prev + DT * g
          v = v < 0 ? 0 : v > 1 ? 1 : v
          A2[i] = v
          gRate[i] = v - prev
        }
      }
      const t = A
      A = A2
      A2 = t
    }

    // Sow a soft disc of matter under the pointer — the dose that births life.
    function sow() {
      if (cur.amp < 0.01 || cur.x < 0) return
      const rect = canvas!.getBoundingClientRect()
      const px = (cur.x / rect.width) * cols
      const py = (cur.y / rect.height) * rows
      const rad = KERNEL_R
      const rr = (rad * 0.6) * (rad * 0.6)
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const d2 = dx * dx + dy * dy
          if (d2 > rad * rad) continue
          const x = (Math.round(px) + dx + cols) % cols
          const y = (Math.round(py) + dy + rows) % rows
          const add = cur.amp * 0.6 * Math.exp(-d2 / (2 * rr))
          const i = y * cols + x
          const nv = A[i] + add
          A[i] = nv > 1 ? 1 : nv
        }
      }
    }

    // Base rest ink, warming through teal toward lime as a cell fills; a cell
    // that is actively growing gets a lime push, so the living front glows.
    const br = 10
    const bg = 13
    const bb = 18
    const tr = 54
    const tg = 150
    const tb = 140 // teal mid-stop
    const lr = 220
    const lg = 248
    const lb = 124 // lime high-stop

    function draw() {
      if (!image) return
      const data = image.data
      const n = cols * rows
      for (let i = 0; i < n; i++) {
        const v = A[i]
        let r: number
        let g: number
        let b: number
        if (v < 0.5) {
          // rest ink -> teal
          const t = v / 0.5
          r = br + (tr - br) * t
          g = bg + (tg - bg) * t
          b = bb + (tb - bb) * t
        } else {
          // teal -> lime
          const t = (v - 0.5) / 0.5
          r = tr + (lr - tr) * t
          g = tg + (lg - tg) * t
          b = tb + (lb - tb) * t
        }
        // Living-front glow: positive growth pushes the cell toward lime.
        const front = gRate[i]
        if (front > 0) {
          const push = Math.min(1, front * 12)
          r += (lr - r) * push * 0.6
          g += (lg - g) * push * 0.6
          b += (lb - b) * push * 0.6
        }
        const j = i * 4
        data[j] = r
        data[j + 1] = g
        data[j + 2] = b
        data[j + 3] = 255
      }
      ctx!.putImageData(image, 0, 0)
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
      // Run forward to a settled lattice at the set climate and draw once; no
      // loop, no drift, no pointer. Bounded so even a large grid resolves fast.
      const develop = () => {
        const mu = MU_MIN + growthRef.current * (MU_MAX - MU_MIN)
        for (let s = 0; s < 360; s++) step(mu)
        draw()
      }
      develop()
      const ro = new ResizeObserver(() => {
        if (resize()) develop()
      })
      ro.observe(canvas)
      return () => ro.disconnect()
    }

    function tick() {
      frame++
      const set = MU_MIN + growthRef.current * (MU_MAX - MU_MIN)
      const mu = driftRef.current
        ? set + DRIFT_AMP * Math.sin((2 * Math.PI * frame) / DRIFT_PERIOD)
        : set
      cur.x += (cur.tx - cur.x) * 0.25
      cur.y += (cur.ty - cur.y) * 0.25
      cur.amp += (cur.tamp - cur.amp) * 0.1
      sow()
      step(mu)
      draw()
      raf = requestAnimationFrame(tick)
    }

    // Give the field a running start so the card is already alive on arrival.
    for (let s = 0; s < 200; s++) step(climateMu)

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
    // climateMu is intentionally out of deps: the running start reads it once at
    // mount, and thereafter the loop reads growthRef so the effect never
    // restarts on a slider tick. `cast` restarts the effect to reseed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, cast])

  return (
    <div className={`flex flex-col items-center gap-7 ${className}`}>
      <div className="relative w-full overflow-hidden rounded-3xl border border-white/10 bg-[#040404] shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9),inset_0_0_60px_rgba(0,0,0,0.6)]">
        <canvas
          ref={canvasRef}
          aria-hidden
          className="block h-[300px] w-full touch-none sm:h-[380px]"
        />
      </div>

      {/* Controls — real, labelled, keyboard-drivable. */}
      <div className="w-full max-w-[520px] space-y-4 rounded-3xl border border-white/10 bg-white/[0.02] p-5">
        <GrowthSlider value={growth} onChange={setGrowth} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Drift</span>
          <button
            type="button"
            role="switch"
            aria-checked={drift}
            aria-label="Drift the growth climate so the field never settles"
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
          ? `Lenia, a continuous cellular automaton, run forward to ${name} and held still. Change the growth climate to settle a different field.`
          : `Lenia: a continuous cellular automaton where every cell holds a real value and feels a smooth ring of neighbours, growing where that reading sits at the sweet spot and starving otherwise, so soft self-maintaining solitons form, drift, divide and heal into ${name}. Set the growth climate, leave drift on so the climate slowly breathes and the field never fully settles, drag across it to sow fresh matter, or recast for a new world.`}
      </span>
    </div>
  )
}
