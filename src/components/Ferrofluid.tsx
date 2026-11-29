import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

// A pool of ferrofluid that spikes toward a magnet — the pointer is the magnet.
//
// Real ferrofluid, a colloid of nanoscale magnetite in oil, does something
// uncanny under a field: its flat surface breaks into a lattice of sharp,
// self-organising peaks, the Rosensweig (normal-field) instability. Hold the
// magnet closer and the spikes grow taller and sharper; slide it sideways and
// the whole crop of peaks leans and follows. This recreates that, not as a
// video but as a live field you drive.
//
// Technique: the same gooey-filter metaball trick the MetaBalls field uses. A
// row of fat circles makes a continuous puddle; above each of a dozen fixed
// spike roots sits a short chain of shrinking circles. At rest the chain
// collapses into the pool and shows nothing. As the magnet nears a root the
// chain extends upward toward it, each circle smaller and higher — a tapering
// cone — and the SVG blur-plus-alpha-crush fuses the chain into one smooth
// liquid spike with a stretched neck, exactly the way the real fluid necks up.
// A vertical gradient fills the whole mass, ink at the pool, warming to the
// house lime only where a spike reaches high enough to catch the light, so a
// tall peak tips bright while the puddle stays black.
//
// Everything is written straight to circle attributes inside one rAF loop —
// no per-circle React state on the hot path. Until the pointer takes over, a
// magnet roams on its own so the pool is always spiking before you touch it.
// Under reduced motion it paints one still frame of a few gentle peaks, with
// no loop and no listeners. Decorative, so the whole field is aria-hidden.

const SPIKES = 12 // number of fixed spike roots across the pool
const LINKS = 4 // circles per spike chain (root + 3 rising)
const POOL = 9 // fat circles forming the continuous puddle

let uid = 0

export function Ferrofluid({ className = '' }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const blurRef = useRef<SVGFEGaussianBlurElement>(null)
  const gradRef = useRef<SVGLinearGradientElement>(null)
  const poolRefs = useRef<(SVGCircleElement | null)[]>([])
  const spikeRefs = useRef<(SVGCircleElement | null)[]>([]) // flat: spike*LINKS + link
  const magRef = useRef<SVGGElement>(null)
  const reduce = useReducedMotion()
  const idRef = useRef(0)
  if (idRef.current === 0) idRef.current = ++uid
  const filterId = `ferro-${idRef.current}`
  const gradId = `ferro-grad-${idRef.current}`

  useEffect(() => {
    const wrap = wrapRef.current
    const svg = svgRef.current
    if (!wrap || !svg) return

    let w = 0
    let h = 0
    let raf = 0
    let poolTop = 0
    let rootR = 0
    let maxH = 0

    // The magnet: a target the pointer sets, eased toward for weight. `power`
    // ramps up while held and on press, so a tap visibly intensifies the crop.
    const mag = { x: 0, y: 0, tx: 0, ty: 0, active: false, pressed: false, power: 0 }
    // Per-spike eased height + lean, so peaks rise and fall with real inertia.
    const heights = new Float32Array(SPIKES)

    function place(c: SVGCircleElement | null, x: number, y: number, r: number) {
      if (!c) return
      c.setAttribute('cx', x.toFixed(1))
      c.setAttribute('cy', y.toFixed(1))
      c.setAttribute('r', Math.max(0, r).toFixed(1))
    }

    function spikeX(i: number) {
      // Evenly spaced across the inner width, inset from the walls.
      return w * (0.1 + (0.8 * i) / (SPIKES - 1))
    }

    function measure() {
      const rect = wrap!.getBoundingClientRect()
      w = Math.max(1, rect.width)
      h = Math.max(1, rect.height)
      svg!.setAttribute('viewBox', `0 0 ${w} ${h}`)
      poolTop = h * 0.66
      rootR = Math.min(w / (SPIKES * 1.4), h * 0.12)
      maxH = h * 0.42
      // Blur wide enough to weld a spike's chain into one body, not so wide the
      // whole pool smears; tied to the root radius so it tracks any size.
      if (blurRef.current) blurRef.current.setAttribute('stdDeviation', (rootR * 0.6).toFixed(2))
      // Gradient spans from the tallest a spike can reach (lime) down into the
      // pool (ink), in user space so a circle's colour depends on its height.
      const g = gradRef.current
      if (g) {
        g.setAttribute('x1', '0')
        g.setAttribute('x2', '0')
        g.setAttribute('y1', (poolTop - maxH).toFixed(1))
        g.setAttribute('y2', (poolTop + rootR).toFixed(1))
      }
      if (!mag.active) {
        mag.x = mag.tx = w / 2
        mag.y = mag.ty = poolTop - maxH * 0.6
      }
    }

    // Lay the continuous puddle: fat overlapping circles along the rest line.
    function paintPool() {
      for (let i = 0; i < POOL; i++) {
        const x = w * (0.06 + (0.88 * i) / (POOL - 1))
        place(poolRefs.current[i], x, poolTop + rootR * 0.5, rootR * 1.15)
      }
    }

    // Render each spike's chain from its current height + lean toward the magnet.
    function paintSpikes() {
      for (let s = 0; s < SPIKES; s++) {
        const sx = spikeX(s)
        const hgt = heights[s]
        const lean = (mag.x - sx) * 0.1 * (hgt / maxH)
        for (let l = 0; l < LINKS; l++) {
          const f = l / (LINKS - 1) // 0 at root, 1 at tip
          const cy = poolTop - hgt * f
          const cx = sx + lean * f
          const r = rootR * (1 - f * 0.72)
          place(spikeRefs.current[s * LINKS + l], cx, cy, r)
        }
      }
    }

    function targetHeight(s: number) {
      const sx = spikeX(s)
      const dx = (sx - mag.x) / (w * 0.09)
      const near = Math.exp(-dx * dx) // horizontal reach of the field
      // Vertical pull: strongest when the magnet hovers just above the pool,
      // easing off as it is lifted away — the real 1/distance feel, clamped.
      const above = poolTop - mag.y
      const vert = Math.max(0, Math.min(1, above / (maxH * 0.9)))
      return maxH * near * vert * mag.power
    }

    if (reduce) {
      // One calm, static crop: three gentle peaks near the middle, no motion.
      measure()
      paintPool()
      mag.x = w / 2
      mag.power = 0.7
      for (let s = 0; s < SPIKES; s++) heights[s] = targetHeight(s)
      paintSpikes()
      if (magRef.current) magRef.current.setAttribute('opacity', '0')
      const ro = new ResizeObserver(() => {
        measure()
        paintPool()
        mag.x = w / 2
        for (let s = 0; s < SPIKES; s++) heights[s] = targetHeight(s)
        paintSpikes()
      })
      ro.observe(wrap)
      return () => ro.disconnect()
    }

    function frame(ts: number) {
      const t = ts / 1000
      // Ease the magnet toward its target; a little float so it never sits dead.
      mag.x += (mag.tx - mag.x) * 0.16
      mag.y += (mag.ty - mag.y) * 0.16
      // Power ramps toward a resting hover, stronger while touched, stronger
      // still on press — a tap pulls the whole crop up.
      const want = mag.pressed ? 1.25 : mag.active ? 1 : 0.85
      mag.power += (want - mag.power) * 0.08

      // When no one is driving, the magnet roams on a slow Lissajous so the
      // pool is always alive; a breathing lift keeps even the resting field
      // from going perfectly still.
      if (!mag.active) {
        mag.tx = w * (0.5 + 0.34 * Math.sin(t * 0.34))
        mag.ty = poolTop - maxH * (0.52 + 0.16 * Math.sin(t * 0.52 + 1.2))
      }

      for (let s = 0; s < SPIKES; s++) {
        const tgt = targetHeight(s)
        // Rising is quick and eager, falling is slower and syrupy — fluid, not
        // springy — with a faint shimmer so a held spike still trembles.
        const k = tgt > heights[s] ? 0.22 : 0.12
        heights[s] += (tgt - heights[s]) * k
        if (heights[s] > maxH * 0.04) {
          heights[s] += Math.sin(t * 6 + s) * maxH * 0.006
        }
      }

      paintSpikes()
      // The magnet marker: a faint lime ring hovering where the field pulls,
      // so the control is legible. Brighter while actively driven.
      const m = magRef.current
      if (m) {
        m.setAttribute('transform', `translate(${mag.x.toFixed(1)} ${mag.y.toFixed(1)})`)
        m.setAttribute('opacity', (0.25 + 0.4 * (mag.active ? 1 : 0.4)).toFixed(2))
      }
      raf = requestAnimationFrame(frame)
    }

    function toLocal(e: PointerEvent) {
      const rect = wrap!.getBoundingClientRect()
      mag.tx = e.clientX - rect.left
      mag.ty = e.clientY - rect.top
      mag.active = true
    }
    function onMove(e: PointerEvent) {
      toLocal(e)
    }
    function onDown(e: PointerEvent) {
      toLocal(e)
      mag.pressed = true
    }
    function onUp() {
      mag.pressed = false
    }
    function onLeave() {
      mag.active = false
      mag.pressed = false
    }

    measure()
    paintPool()
    const ro = new ResizeObserver(() => {
      measure()
      paintPool()
    })
    ro.observe(wrap)
    wrap.addEventListener('pointermove', onMove)
    wrap.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    wrap.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      wrap.removeEventListener('pointermove', onMove)
      wrap.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      wrap.removeEventListener('pointerleave', onLeave)
    }
  }, [reduce])

  return (
    <div ref={wrapRef} aria-hidden className={`relative h-full w-full touch-none ${className}`}>
      <svg ref={svgRef} className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <filter id={filterId}>
            <feGaussianBlur ref={blurRef} in="SourceGraphic" stdDeviation="12" result="blur" />
            {/* Crush the alpha so the blurred circles snap back to a hard liquid
                edge where they overlap — the gooey weld that makes the necks. */}
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
            />
          </filter>
          <linearGradient ref={gradRef} id={gradId} gradientUnits="userSpaceOnUse">
            {/* Tips catch the house lime; the body falls fast to near-black ink. */}
            <stop offset="0" stopColor="#DCF87C" />
            <stop offset="0.28" stopColor="#8aa33f" />
            <stop offset="0.6" stopColor="#1b2410" />
            <stop offset="1" stopColor="#060606" />
          </linearGradient>
        </defs>
        <g filter={`url(#${filterId})`} fill={`url(#${gradId})`}>
          {Array.from({ length: POOL }).map((_, i) => (
            <circle
              key={`p${i}`}
              ref={(el) => {
                poolRefs.current[i] = el
              }}
              cx="0"
              cy="0"
              r="0"
            />
          ))}
          {Array.from({ length: SPIKES * LINKS }).map((_, i) => (
            <circle
              key={`s${i}`}
              ref={(el) => {
                spikeRefs.current[i] = el
              }}
              cx="0"
              cy="0"
              r="0"
            />
          ))}
        </g>
        {/* The magnet, drawn above the fluid and never intercepting the pointer. */}
        <g ref={magRef} opacity="0" style={{ pointerEvents: 'none' }}>
          <circle r="13" fill="none" stroke="#DCF87C" strokeWidth="1.5" />
          <circle r="2.5" fill="#DCF87C" />
        </g>
      </svg>
    </div>
  )
}
