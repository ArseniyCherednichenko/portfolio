import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

// Helicorder — the paper-drum seismograph, the one display in the signal corner
// that writes rather than sweeps. A real helicorder is a slowly turning drum of
// paper under a pen: the pen traces the ground's motion left to right, and when
// it reaches the right edge the drum has crept up by one line, so a day of
// shaking stacks into a wall of parallel traces, newest at the bottom. That
// slow upward creep is the whole character of the instrument, and it is what the
// Oscilloscope, the Spectrum and the Sonar beside it do not have — they each
// hold a steady figure; this one is a record being written, every lane a
// different slice of the past.
//
// The signal is synthesised, not recorded. A calm microtremor — a few slow,
// incommensurate sines plus a gently smoothed random walk — is the ground at
// rest, the ever-present fuzz a seismometer reads even on a quiet day. Over it,
// events arrive at random (a Poisson process, roughly one every twenty seconds):
// each is a wave packet with a fast onset and a long exponential tail riding a
// higher carrier frequency, the shape of a small, distant quake. The pointer is
// a boot on the ground: press or drag over the drum and you inject an event
// there and then, so a fresh burst rolls out from under the cursor — and the
// samples written while you were pressing are stamped warm, so the house lime
// trails the shock up the drum as the record scrolls, a quake you can see age.
//
// One canvas, one RAF loop. Two flat ring buffers hold the amplitude and the
// pointer-heat of every visible sample with no per-sample React state; the whole
// stack scrolls up by the fractional lane elapsed so the creep is continuous
// rather than a jump each line. DPR-capped and ResizeObserver-driven. Under
// reduced motion the loop never starts: a single quiet record, pre-rolled with
// one event already written into it, is drawn once and held. Decorative, so
// aria-hidden.

export function Helicorder({
  className = '',
  accent = '220,248,124',
}: {
  className?: string
  /** Warm (pointer-excited) colour as an "r,g,b" string. */
  accent?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const [ar, ag, ab] = accent.split(',').map((n) => parseInt(n, 10))
    // Cool indigo the resting trace is written in; warms toward the accent where
    // the pointer excited the ground.
    const cr = 150
    const cg = 170
    const cb = 210
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const SR = 60 // model samples per second
    const LANE_SECONDS = 7 // seconds of record per horizontal lane
    const LANE_SAMPLES = Math.round(SR * LANE_SECONDS)
    const LANE_PITCH = 26 // vertical pixels between lane baselines
    const MARGIN_L = 40 // left gutter for the minute ticks
    const MARGIN_R = 14
    const PAD_Y = 22

    let w = 0
    let h = 0
    let lanes = 0 // visible whole lanes
    let total = 0 // ring capacity in samples
    // Ring buffers over a conceptual tape of samples. Sample with global index g
    // lives at amp[g % total]; we only ever read the most recent ~lanes*LANE
    // samples, well inside the ring, so the wrap is always safe.
    let amp = new Float32Array(0)
    let hot = new Float32Array(0)
    let written = 0 // total samples ever written (the next global index)
    let raf = 0

    // The synthesised ground. A handful of slow sines (the microtremor) plus a
    // smoothed random walk, with active events summed on top.
    type Quake = { t0: number; mag: number; rise: number; decay: number; freq: number; phase: number }
    let quakes: Quake[] = []
    let walk = 0
    let walkTarget = 0
    let modelT = 0 // seconds of model time elapsed
    let sinceQuake = 0
    let nextGap = 6 + Math.random() * 10

    // The pointer: eases under the cursor; heat spikes on press and decays, and is
    // what stamps the warm colour into the samples written while pressing.
    const cur = { x: 0, y: 0, tx: 0, ty: 0, inside: false, heat: 0 }
    let appear = 0

    function spawnQuake(mag: number) {
      quakes.push({
        t0: modelT,
        mag,
        rise: 0.12 + Math.random() * 0.18,
        decay: 0.9 + Math.random() * 1.8,
        freq: 5 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
      })
      if (quakes.length > 24) quakes.shift()
    }

    // Ground displacement at the current model time.
    function sample(): number {
      const t = modelT
      // Microtremor: incommensurate slow components over a smoothed random walk —
      // small, but lively enough that every resting lane reads as a live trace.
      let v =
        0.11 * Math.sin(t * 2.0 + 0.4) +
        0.08 * Math.sin(t * 3.7 + 1.1) +
        0.055 * Math.sin(t * 6.3 + 2.7)
      v += walk * 0.13
      // Events.
      for (let i = 0; i < quakes.length; i++) {
        const q = quakes[i]
        const dt = t - q.t0
        if (dt < 0) continue
        const env = (1 - Math.exp(-dt / q.rise)) * Math.exp(-dt / q.decay)
        if (env < 0.0008) continue
        v += q.mag * env * Math.sin((t * q.freq + q.phase) * Math.PI * 2)
      }
      return v
    }

    function push(a: number, hv: number) {
      const i = written % total
      amp[i] = a
      hot[i] = hv
      written++
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      w = rect.width
      h = rect.height
      canvas!.width = Math.round(w * dpr)
      canvas!.height = Math.round(h * dpr)
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      lanes = Math.max(3, Math.floor((h - PAD_Y * 2) / LANE_PITCH))
      // Capacity: every visible lane plus two spare, so a smooth upward scroll
      // never runs off the top of what we are holding.
      total = (lanes + 2) * LANE_SAMPLES
      amp = new Float32Array(total)
      hot = new Float32Array(total)
      written = 0
    }

    // Pre-roll the ring so the drum is never caught half-empty — fills the whole
    // visible history with resting ground and, for the still frame, one event.
    function preroll(withEvent: boolean) {
      if (withEvent) {
        modelT = 0
        spawnQuake(0.85)
        modelT = -(total / SR)
      } else {
        modelT = -(total / SR)
      }
      const step = 1 / SR
      for (let k = 0; k < total; k++) {
        modelT += step
        walkTarget += (Math.random() - 0.5) * 0.3
        walkTarget = Math.max(-1, Math.min(1, walkTarget * 0.985))
        walk += (walkTarget - walk) * 0.08
        push(sample(), 0)
      }
    }

    // The drum as a single conceptual tape of samples. Sample g sits in row
    // R(g) = floor(g / LANE_SAMPLES), column g mod LANE_SAMPLES. The newest row
    // is the one holding the latest sample; it sits at the bottom, and the whole
    // stack creeps up by the fraction of that row already written so the scroll
    // is continuous rather than a jump each line. x() maps a column to the drum
    // width; yBase(row) maps a row to its baseline on screen given that creep.
    function colX(col: number, innerW: number) {
      return MARGIN_L + (col / (LANE_SAMPLES - 1)) * innerW
    }

    function drawTrace() {
      ctx!.clearRect(0, 0, w, h)
      const innerW = w - MARGIN_L - MARGIN_R
      const gain = LANE_PITCH * 0.5 // vertical pixels per unit amplitude
      if (written < 2) return

      const lastG = written - 1
      const newestRow = Math.floor(lastG / LANE_SAMPLES)
      const frac = (written % LANE_SAMPLES) / LANE_SAMPLES // 0..1 creep of the stack
      const bottomY = h - PAD_Y
      const yBase = (row: number) => bottomY - (newestRow - row) * LANE_PITCH - frac * LANE_PITCH
      const firstRow = Math.max(0, newestRow - lanes) // one extra row scrolling off the top

      // Faint lane guide lines and the time gutter down the left.
      ctx!.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace'
      ctx!.textAlign = 'right'
      ctx!.textBaseline = 'middle'
      for (let row = firstRow; row <= newestRow; row++) {
        const y = yBase(row)
        if (y < PAD_Y - LANE_PITCH || y > h - PAD_Y + LANE_PITCH) continue
        ctx!.strokeStyle = 'rgba(255,255,255,0.045)'
        ctx!.lineWidth = 1
        ctx!.beginPath()
        ctx!.moveTo(MARGIN_L, y)
        ctx!.lineTo(w - MARGIN_R, y)
        ctx!.stroke()
        const ago = newestRow - row
        if (y >= PAD_Y && y <= h - PAD_Y && (ago === 0 || ago % 2 === 0)) {
          ctx!.fillStyle = 'rgba(255,255,255,0.24)'
          ctx!.fillText(ago === 0 ? 'now' : `-${ago * LANE_SECONDS}s`, MARGIN_L - 8, y)
        }
      }

      ctx!.lineCap = 'round'
      ctx!.lineJoin = 'round'

      for (let row = firstRow; row <= newestRow; row++) {
        const baseY = yBase(row)
        if (baseY < PAD_Y - LANE_PITCH * 2 || baseY > h - PAD_Y + LANE_PITCH * 2) continue
        const gStart = row * LANE_SAMPLES
        const gEnd = Math.min(gStart + LANE_SAMPLES - 1, lastG) // newest row is partial
        if (gEnd - gStart < 1) continue

        const ageN = (newestRow - row) / lanes // 0 newest .. 1 oldest
        const laneAlpha = Math.max(0.12, 0.92 - ageN * 0.62)

        // Cool base pass, then a warm pass over only the pointer-excited samples.
        for (let pass = 0; pass < 2; pass++) {
          const warm = pass === 1
          ctx!.beginPath()
          let penDown = false
          for (let g = gStart; g <= gEnd; g++) {
            const i = g % total
            const hv = hot[i]
            if (warm && hv < 0.04) {
              penDown = false
              continue
            }
            const col = g - gStart
            const x = colX(col, innerW)
            // Clip the swing so a big event never bleeds into the neighbour lane.
            const yy = baseY - Math.max(-1.3, Math.min(1.3, amp[i])) * gain
            if (!penDown) {
              ctx!.moveTo(x, yy)
              penDown = true
            } else {
              ctx!.lineTo(x, yy)
            }
          }
          if (warm) {
            ctx!.strokeStyle = `rgba(${ar},${ag},${ab},${(0.95 * laneAlpha).toFixed(3)})`
            ctx!.lineWidth = 1.9
          } else {
            ctx!.strokeStyle = `rgba(${cr},${cg},${cb},${laneAlpha.toFixed(3)})`
            ctx!.lineWidth = row === newestRow ? 1.6 : 1.2
          }
          ctx!.stroke()
        }
      }

      // The write head — a small glowing bead at the pen on the newest row.
      const col = lastG - newestRow * LANE_SAMPLES
      const hx = colX(col, innerW)
      const hy = yBase(newestRow) - Math.max(-1.3, Math.min(1.3, amp[lastG % total])) * gain
      const glow = 0.55 + cur.heat * 0.45
      ctx!.fillStyle = `rgba(${ar},${ag},${ab},${glow.toFixed(3)})`
      ctx!.beginPath()
      ctx!.arc(hx, hy, 2.4, 0, Math.PI * 2)
      ctx!.fill()
    }

    function onMove(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      cur.tx = e.clientX - rect.left
      cur.ty = e.clientY - rect.top
      cur.inside = true
    }
    function onLeave() {
      cur.inside = false
    }
    function shake(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      cur.tx = x
      cur.ty = y
      cur.inside = true
      cur.heat = 1
      // Nearer the top of the drum reads as a bigger, further event by convention;
      // keep it lively but bounded.
      spawnQuake(0.6 + Math.random() * 0.5)
    }

    resize()

    if (reduce) {
      preroll(true)
      drawTrace()
      const ro = new ResizeObserver(() => {
        resize()
        preroll(true)
        drawTrace()
      })
      ro.observe(canvas)
      return () => ro.disconnect()
    }

    preroll(false)
    let last = performance.now()
    let acc = 0 // leftover fractional samples to write
    function frame(now: number) {
      let dt = (now - last) / 1000
      last = now
      if (dt > 0.05) dt = 0.05
      appear = Math.min(1, appear + dt / 0.9)

      cur.x += (cur.tx - cur.x) * 0.2
      cur.y += (cur.ty - cur.y) * 0.2
      cur.heat *= Math.pow(0.12, dt) // fast, tactile decay of the pressed glow

      // Random background events.
      sinceQuake += dt
      if (sinceQuake >= nextGap) {
        sinceQuake = 0
        nextGap = 10 + Math.random() * 16
        spawnQuake(0.35 + Math.random() * 0.6)
      }

      // Advance the model and write the samples this frame's time bought.
      acc += dt * SR
      let n = Math.floor(acc)
      acc -= n
      if (n > LANE_SAMPLES) n = LANE_SAMPLES // guard a long tab-away stall
      const step = 1 / SR
      for (let k = 0; k < n; k++) {
        modelT += step
        walkTarget += (Math.random() - 0.5) * 0.3
        walkTarget = Math.max(-1, Math.min(1, walkTarget * 0.985))
        walk += (walkTarget - walk) * 0.08
        push(sample(), cur.inside ? cur.heat : 0)
      }
      // Retire events whose tail has fully decayed.
      if (quakes.length) quakes = quakes.filter((q) => modelT - q.t0 < q.decay * 9)

      ctx!.globalAlpha = appear
      drawTrace()
      ctx!.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }

    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('pointerdown', shake)
    // ResizeObserver fires once immediately on observe and again on every size
    // change; each time we must reallocate AND refill, or the drum is left with
    // only the live-written newest row and the rest of the wall goes blank.
    const ro = new ResizeObserver(() => {
      resize()
      preroll(false)
      last = performance.now()
      acc = 0
    })
    ro.observe(canvas)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('pointerdown', shake)
      ro.disconnect()
    }
  }, [reduce, accent])

  return <canvas ref={ref} className={`h-full w-full ${className}`} aria-hidden="true" />
}

export default Helicorder
