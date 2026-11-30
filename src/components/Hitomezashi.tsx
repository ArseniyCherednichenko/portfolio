import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

// Hitomezashi — "one-stitch" sashiko, the Japanese running-stitch embroidery
// that mends cloth by covering it in a grid of little dashes. The trick is that
// the whole intricate field is decided by two one-dimensional sequences of coin
// flips: one bit per horizontal thread-line, one bit per vertical thread-line.
//
// On horizontal line i, the segment between columns j and j+1 is stitched when
// (j + hbit[i]) is even; on vertical line j, the segment between rows i and i+1
// is stitched when (i + vbit[j]) is even. That is the entire rule. Because the
// two horizontal segments meeting at any interior vertex differ in j's parity,
// exactly one of them is drawn — and likewise exactly one of the two vertical
// segments — so every interior vertex carries exactly two stitches. A graph in
// which every vertex has degree two is a union of closed loops, which is why a
// handful of random bits always resolves into the clean, non-crossing, maze-like
// tangle of loops you see: the order is a theorem, not a tuning.
//
// Alive: a slow metronome flips one random thread-bit every beat and the stitches
// on that one line cross-fade to their inverted state, so the whole field quietly
// re-knits itself one thread at a time — you can follow the single change ripple
// through the loops. The pointer warms nearby stitches from cool indigo to lime
// with a soft distance falloff; press or drag to re-seed a fresh cloth from the
// point you touched. One canvas, one RAF loop, DPR-aware and ResizeObserver-driven;
// the bits, their previous state, and per-line flip progress live in flat typed
// arrays with no per-stitch React state. Under reduced motion there is no loop and
// no pointer — the cloth is seeded once and drawn as a single calm, balanced field.
// Decorative, so aria-hidden.

export function Hitomezashi({
  className = '',
  accent = '220,248,124',
  cell = 26,
}: {
  className?: string
  /** Lit-stitch colour as an "r,g,b" string. */
  accent?: string
  /** Grid pitch in CSS pixels — smaller is denser and heavier. */
  cell?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const [ar, ag, ab] = accent.split(',').map((n) => parseInt(n, 10))
    // Cool indigo the unlit thread rests at, warming toward the accent near the pointer.
    const br = 150
    const bg = 162
    const bb = 198
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    let w = 0
    let h = 0
    let cols = 0 // number of vertical gridlines
    let rows = 0 // number of horizontal gridlines
    // One bit per gridline, its previous value, and the 0..1 cross-fade progress
    // when it flips (1 = fully settled on the current bit).
    let hbit = new Uint8Array(0)
    let hprev = new Uint8Array(0)
    let hprog = new Float32Array(0)
    let vbit = new Uint8Array(0)
    let vprev = new Uint8Array(0)
    let vprog = new Float32Array(0)
    let raf = 0
    let seed = (Math.random() * 1e9) | 0

    // The pointer: eases under the cursor and swells in while it is over the cloth.
    const cur = { x: 0, y: 0, tx: 0, ty: 0, amp: 0, tamp: 0, active: false }
    const FLIP = 0.45 // seconds for one thread's stitches to cross-fade
    const BEAT = 1.4 // seconds between automatic single-thread flips
    let sinceFlip = 0
    let appear = 0 // 0..1 entrance fade

    // mulberry32 — a tiny deterministic PRNG so a given seed yields a stable cloth.
    function rng(s: number) {
      let a = s | 0
      return () => {
        a |= 0
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
      }
    }

    function seedBits() {
      const rand = rng(seed)
      for (let i = 0; i < rows; i++) {
        hbit[i] = rand() < 0.5 ? 0 : 1
        hprev[i] = hbit[i]
        hprog[i] = 1
      }
      for (let j = 0; j < cols; j++) {
        vbit[j] = rand() < 0.5 ? 0 : 1
        vprev[j] = vbit[j]
        vprog[j] = 1
      }
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      w = rect.width
      h = rect.height
      canvas!.width = Math.round(w * dpr)
      canvas!.height = Math.round(h * dpr)
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      // +2 gridlines so the pattern bleeds past both edges with no bare margin.
      cols = Math.max(2, Math.ceil(w / cell) + 2)
      rows = Math.max(2, Math.ceil(h / cell) + 2)
      hbit = new Uint8Array(rows)
      hprev = new Uint8Array(rows)
      hprog = new Float32Array(rows)
      vbit = new Uint8Array(cols)
      vprev = new Uint8Array(cols)
      vprog = new Float32Array(cols)
      seedBits()
      if (!cur.active) {
        cur.x = cur.tx = w / 2
        cur.y = cur.ty = h / 2
      }
    }

    // Centre the (cols x rows) lattice, shifted half a cell up-left so the
    // overhang is shared evenly on all four sides.
    function originX() {
      return (w - (cols - 1) * cell) / 2
    }
    function originY() {
      return (h - (rows - 1) * cell) / 2
    }

    // How lit a stitch centred at (mx,my) is (0..1) — pure pointer proximity.
    function litAt(mx: number, my: number): number {
      if (cur.amp < 0.001) return 0
      const dx = mx - cur.x
      const dy = my - cur.y
      const sig = cell * 3.4
      return cur.amp * Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig))
    }

    // One running stitch, inset a touch on both ends so adjacent dashes keep the
    // little gaps that read as hand embroidery rather than a solid rule.
    function stitch(x0: number, y0: number, x1: number, y1: number, lit: number, alpha: number) {
      const rr = Math.round(br + (ar - br) * lit)
      const gg = Math.round(bg + (ag - bg) * lit)
      const bbv = Math.round(bb + (ab - bb) * lit)
      ctx!.strokeStyle = `rgba(${rr},${gg},${bbv},${alpha})`
      ctx!.lineWidth = 1.5 + lit * 1.7
      ctx!.beginPath()
      ctx!.moveTo(x0, y0)
      ctx!.lineTo(x1, y1)
      ctx!.stroke()
    }

    const INSET = 0.14 // fraction of a cell trimmed from each end of a stitch

    // Draw the horizontal stitches on line i for a given bit value, at `alpha`.
    function drawH(i: number, bit: number, ox: number, oy: number, alpha: number) {
      const y = oy + i * cell
      for (let j = 0; j < cols - 1; j++) {
        if (((j + bit) & 1) !== 0) continue
        const x0 = ox + (j + INSET) * cell
        const x1 = ox + (j + 1 - INSET) * cell
        const mx = (x0 + x1) / 2
        stitch(x0, y, x1, y, litAt(mx, y), alpha)
      }
    }

    // Draw the vertical stitches on line j for a given bit value, at `alpha`.
    function drawV(j: number, bit: number, ox: number, oy: number, alpha: number) {
      const x = ox + j * cell
      for (let i = 0; i < rows - 1; i++) {
        if (((i + bit) & 1) !== 0) continue
        const y0 = oy + (i + INSET) * cell
        const y1 = oy + (i + 1 - INSET) * cell
        const my = (y0 + y1) / 2
        stitch(x, y0, x, y1, litAt(x, my), alpha)
      }
    }

    function render() {
      ctx!.clearRect(0, 0, w, h)
      ctx!.lineCap = 'round'
      const ox = originX()
      const oy = originY()
      const base = 0.5 * appear

      for (let i = 0; i < rows; i++) {
        const p = hprog[i]
        if (p < 1 && hprev[i] !== hbit[i]) {
          drawH(i, hprev[i], ox, oy, base * (1 - p))
          drawH(i, hbit[i], ox, oy, base * p)
        } else {
          drawH(i, hbit[i], ox, oy, base)
        }
      }
      for (let j = 0; j < cols; j++) {
        const p = vprog[j]
        if (p < 1 && vprev[j] !== vbit[j]) {
          drawV(j, vprev[j], ox, oy, base * (1 - p))
          drawV(j, vbit[j], ox, oy, base * p)
        } else {
          drawV(j, vbit[j], ox, oy, base)
        }
      }
    }

    // Flip one random thread-bit and start its cross-fade — the slow re-knit.
    function flipOne() {
      if (Math.random() < 0.5 && rows > 0) {
        const i = (Math.random() * rows) | 0
        if (hprog[i] >= 1) {
          hprev[i] = hbit[i]
          hbit[i] = hbit[i] ? 0 : 1
          hprog[i] = 0
        }
      } else if (cols > 0) {
        const j = (Math.random() * cols) | 0
        if (vprog[j] >= 1) {
          vprev[j] = vbit[j]
          vbit[j] = vbit[j] ? 0 : 1
          vprog[j] = 0
        }
      }
    }

    function advance(dt: number) {
      for (let i = 0; i < rows; i++) if (hprog[i] < 1) hprog[i] = Math.min(1, hprog[i] + dt / FLIP)
      for (let j = 0; j < cols; j++) if (vprog[j] < 1) vprog[j] = Math.min(1, vprog[j] + dt / FLIP)
    }

    function onMove(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      cur.tx = e.clientX - rect.left
      cur.ty = e.clientY - rect.top
      cur.active = true
      cur.tamp = 1
    }
    function onLeave() {
      cur.active = false
      cur.tamp = 0
    }
    function onDown(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      // Re-seed a fresh cloth, keyed to where the needle went in.
      seed = (((x | 0) * 73856093) ^ ((y | 0) * 19349663) ^ (Date.now() & 0xffff)) | 0
      seedBits()
    }

    resize()

    if (reduce) {
      appear = 1
      const draw = () => {
        render()
      }
      draw()
      const ro = new ResizeObserver(() => {
        resize()
        draw()
      })
      ro.observe(canvas)
      return () => ro.disconnect()
    }

    let last = performance.now()
    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      appear = Math.min(1, appear + dt / 0.8)
      cur.x += (cur.tx - cur.x) * 0.16
      cur.y += (cur.ty - cur.y) * 0.16
      cur.amp += (cur.tamp - cur.amp) * 0.08
      sinceFlip += dt
      if (sinceFlip >= BEAT) {
        sinceFlip = 0
        flipOne()
      }
      advance(dt)
      render()
      raf = requestAnimationFrame(frame)
    }

    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('pointerdown', onDown)
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('pointerdown', onDown)
      ro.disconnect()
    }
  }, [reduce, accent, cell])

  return <canvas ref={ref} className={`h-full w-full ${className}`} aria-hidden="true" />
}

export default Hitomezashi
