import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

// A tilt labyrinth — the wooden maze with a steel ball you guide to the goal by
// tipping the whole board, the way the hand-held ones do. There is no path to
// click and no cursor that drags the ball; you lean the board toward where you
// want to go and gravity does the rest, and the skill is in leaning gently and
// catching the ball before it rolls into a hole.
//
// Distinct from its neighbours. The Maze in the pointer fields draws a solved
// route; the Pathfinding visualises an algorithm searching. This one is not
// about the route at all — the route is fixed and plainly visible — it is about
// the *control problem*: a rolling mass under a gravity you steer, and the trap
// holes that punish a heavy hand. It is the one toy here you can lose.
//
// The physics is honest, not scripted. A tilt sets a gravity vector — the
// pointer's offset from the board's centre, or the arrow keys, pitched to a cap
// so the board never tips past a believable angle. The ball integrates that
// acceleration under a rolling friction (v *= e^(-k·dt)), with its speed capped
// below the wall thickness per frame and the step split in two so it can never
// tunnel through a baffle. Walls are axis-aligned, so a collision is the closest
// point on the rectangle to the ball's centre: push the ball back out along that
// normal and reflect the velocity into it with a low restitution — steel on
// wood barely bounces. A hole captures the ball when its centre crosses the rim;
// a trap resets it to the start and counts the fall, the goal stops the clock.
//
// Built as inline SVG whose ball and highlight are written straight into the DOM
// each frame off the animation loop — the fast-moving parts never pass through
// React state, so only the clock, the fall tally and the won/lost status (an
// aria-live line) re-render, at a throttle. The board carries a faint 3-D tip in
// the tilt direction so leaning it reads; the drilled holes are dark wells, the
// goal ringed in the house lime, the ball a bright bearing with a specular
// highlight that slides against the lean.
//
// Reduced motion: the decorative board tip and the sliding highlight are
// dropped, and the won/lost flash becomes a quiet hold instead of a pulse — but
// the ball still rolls, because rolling it is the whole toy, and the motion it
// makes is small, deliberate and entirely the player's own.

interface LabyrinthProps {
  className?: string
}

// ---- Geometry (SVG user units; the board is VIEW×VIEW) --------------------
const VIEW = 360
const CENTER = VIEW / 2
const WALL = 14 // wall / border thickness
const R = 11 // ball radius
const HR = 15 // hole radius (capture happens when the centre is within this)

// Axis-aligned walls: the border, then three baffles that leave alternating
// gaps so the only way down is a right–left–right–left zigzag.
interface Rect {
  x: number
  y: number
  w: number
  h: number
}
const WALLS: Rect[] = [
  // border
  { x: 0, y: 0, w: VIEW, h: WALL },
  { x: 0, y: VIEW - WALL, w: VIEW, h: WALL },
  { x: 0, y: 0, w: WALL, h: VIEW },
  { x: VIEW - WALL, y: 0, w: WALL, h: VIEW },
  // baffles — gaps are on the right (B1), left (B2), right (B3)
  { x: WALL, y: 104, w: 236, h: WALL }, // gap: x 250..346
  { x: 110, y: 184, w: VIEW - WALL - 110, h: WALL }, // gap: x 14..110
  { x: WALL, y: 264, w: 236, h: WALL }, // gap: x 250..346
]

const START = { x: 40, y: 40 }
const GOAL = { x: 50, y: 316 }
// Trap holes, each sitting just inside the route so a careless run finds one.
const TRAPS = [
  { x: 200, y: 64 },
  { x: 298, y: 150 },
  { x: 180, y: 228 },
  { x: 280, y: 320 },
]

// ---- Physics constants ----------------------------------------------------
const GRAV = 900 // units/s² at full tilt
const FRICTION = 2.1 // rolling drag: v *= e^(-FRICTION·dt)
const MAXV = 260 // speed cap (< WALL·fps so a step can't cross a baffle)
const RESTITUTION = 0.32 // steel on wood barely rebounds
const TILT_RETURN = 9 // how fast the tilt eases back to flat when let go (1/s)

function clampMag(x: number, y: number, max: number): [number, number] {
  const m = Math.hypot(x, y)
  if (m <= max || m === 0) return [x, y]
  const s = max / m
  return [x * s, y * s]
}

// Resolve the ball (circle at p, radius R) against one rectangle. Mutates the
// position/velocity objects in place and returns whether a hit occurred.
function collideRect(p: { x: number; y: number }, v: { x: number; y: number }, r: Rect): boolean {
  const nearestX = Math.max(r.x, Math.min(p.x, r.x + r.w))
  const nearestY = Math.max(r.y, Math.min(p.y, r.y + r.h))
  let dx = p.x - nearestX
  let dy = p.y - nearestY
  let dist = Math.hypot(dx, dy)
  if (dist >= R) return false
  if (dist === 0) {
    // Centre is inside the rect — push out along the shallowest axis.
    const left = p.x - r.x
    const right = r.x + r.w - p.x
    const top = p.y - r.y
    const bottom = r.y + r.h - p.y
    const min = Math.min(left, right, top, bottom)
    if (min === left) {
      dx = -1
      dy = 0
    } else if (min === right) {
      dx = 1
      dy = 0
    } else if (min === top) {
      dx = 0
      dy = -1
    } else {
      dx = 0
      dy = 1
    }
    dist = 0.0001
  }
  const nx = dx / dist
  const ny = dy / dist
  // Push out of penetration.
  const pen = R - dist
  p.x += nx * pen
  p.y += ny * pen
  // Reflect the velocity component along the normal.
  const vn = v.x * nx + v.y * ny
  if (vn < 0) {
    v.x -= (1 + RESTITUTION) * vn * nx
    v.y -= (1 + RESTITUTION) * vn * ny
  }
  return true
}

export function Labyrinth({ className }: LabyrinthProps) {
  const reduce = useReducedMotion()
  const uid = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const ballRef = useRef<SVGGElement>(null)
  const shineRef = useRef<SVGCircleElement>(null)

  // Physics state lives in refs, off the React render path.
  const pos = useRef({ ...START })
  const vel = useRef({ x: 0, y: 0 })
  const tilt = useRef({ x: 0, y: 0 }) // current (eased) tilt, -1..1 each axis
  const target = useRef({ x: 0, y: 0 }) // tilt the input is asking for
  const keys = useRef({ up: false, down: false, left: false, right: false })
  const phase = useRef<'rolling' | 'won' | 'lost'>('rolling')
  const startedAt = useRef<number | null>(null)
  const raf = useRef<number | null>(null)

  const [elapsed, setElapsed] = useState(0)
  const [falls, setFalls] = useState(0)
  const [best, setBest] = useState<number | null>(null)
  const [status, setStatus] = useState<'rolling' | 'won' | 'lost'>('rolling')
  const [flash, setFlash] = useState<null | { kind: 'won' | 'lost'; at: number }>(null)

  const reset = useCallback((full: boolean) => {
    pos.current = { ...START }
    vel.current = { x: 0, y: 0 }
    phase.current = 'rolling'
    startedAt.current = null
    setStatus('rolling')
    if (full) {
      setElapsed(0)
      setFalls(0)
      setFlash(null)
    }
  }, [])

  // Pointer over the board → tilt toward the pointer.
  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const svg = svgRef.current
    if (!svg || phase.current === 'won') return
    const rect = svg.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * VIEW
    const py = ((e.clientY - rect.top) / rect.height) * VIEW
    const [tx, ty] = clampMag((px - CENTER) / CENTER, (py - CENTER) / CENTER, 1)
    target.current = { x: tx, y: ty }
  }, [])

  const onPointerLeave = useCallback(() => {
    if (!keys.current.up && !keys.current.down && !keys.current.left && !keys.current.right) {
      target.current = { x: 0, y: 0 }
    }
  }, [])

  const applyKeyTilt = useCallback(() => {
    const k = keys.current
    const x = (k.right ? 1 : 0) - (k.left ? 1 : 0)
    const y = (k.down ? 1 : 0) - (k.up ? 1 : 0)
    const [tx, ty] = clampMag(x, y, 1)
    target.current = { x: tx, y: ty }
  }, [])

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const map: Record<string, keyof typeof keys.current> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      }
      if (e.key in map) {
        e.preventDefault()
        keys.current[map[e.key]] = true
        applyKeyTilt()
      } else if (e.key === 'r' || e.key === 'R') {
        reset(true)
      }
    },
    [applyKeyTilt, reset]
  )

  const onKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      const map: Record<string, keyof typeof keys.current> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      }
      if (e.key in map) {
        keys.current[map[e.key]] = false
        applyKeyTilt()
      }
    },
    [applyKeyTilt]
  )

  // The animation loop: ease the tilt, integrate the ball, collide, check holes.
  useEffect(() => {
    let last = performance.now()
    let lastReadout = 0

    const step = (now: number) => {
      raf.current = requestAnimationFrame(step)
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now

      // Ease current tilt toward the input target.
      const te = 1 - Math.exp(-TILT_RETURN * dt)
      tilt.current.x += (target.current.x - tilt.current.x) * te
      tilt.current.y += (target.current.y - tilt.current.y) * te

      if (phase.current === 'rolling') {
        // Two substeps so a fast ball cannot skip through a wall.
        const SUB = 2
        const h = dt / SUB
        for (let s = 0; s < SUB; s++) {
          const ax = GRAV * tilt.current.x
          const ay = GRAV * tilt.current.y
          vel.current.x += ax * h
          vel.current.y += ay * h
          const fr = Math.exp(-FRICTION * h)
          vel.current.x *= fr
          vel.current.y *= fr
          const [cvx, cvy] = clampMag(vel.current.x, vel.current.y, MAXV)
          vel.current.x = cvx
          vel.current.y = cvy
          pos.current.x += vel.current.x * h
          pos.current.y += vel.current.y * h
          for (const w of WALLS) collideRect(pos.current, vel.current, w)
        }

        // Started the clock on the first real movement.
        if (startedAt.current === null && (Math.abs(vel.current.x) > 6 || Math.abs(vel.current.y) > 6)) {
          startedAt.current = now
        }

        // Holes: goal first, then the traps.
        const dGoal = Math.hypot(pos.current.x - GOAL.x, pos.current.y - GOAL.y)
        if (dGoal < HR) {
          phase.current = 'won'
          vel.current = { x: 0, y: 0 }
          pos.current = { ...GOAL }
          const t = startedAt.current ? (now - startedAt.current) / 1000 : 0
          setStatus('won')
          setElapsed(t)
          setFlash({ kind: 'won', at: now })
          setBest((b) => (b === null || t < b ? Number(t.toFixed(1)) : b))
        } else {
          for (const tr of TRAPS) {
            if (Math.hypot(pos.current.x - tr.x, pos.current.y - tr.y) < HR) {
              phase.current = 'lost'
              setStatus('lost')
              setFalls((f) => f + 1)
              setFlash({ kind: 'lost', at: now })
              // Drop briefly, then respawn at the start.
              window.setTimeout(() => reset(false), reduce ? 60 : 420)
              break
            }
          }
        }
      }

      // Write the ball + highlight straight to the DOM.
      const g = ballRef.current
      if (g) g.setAttribute('transform', `translate(${pos.current.x.toFixed(2)} ${pos.current.y.toFixed(2)})`)
      const shine = shineRef.current
      if (shine && !reduce) {
        shine.setAttribute('cx', (-tilt.current.x * 3.2).toFixed(2))
        shine.setAttribute('cy', (-tilt.current.y * 3.2 - 3).toFixed(2))
      }
      // The decorative board tip.
      const board = boardRef.current
      if (board && !reduce) {
        board.style.transform = `perspective(900px) rotateX(${(-tilt.current.y * 7).toFixed(2)}deg) rotateY(${(tilt.current.x * 7).toFixed(2)}deg)`
      }

      // Throttled live clock while rolling.
      if (phase.current === 'rolling' && startedAt.current !== null && now - lastReadout > 100) {
        lastReadout = now
        setElapsed((now - startedAt.current) / 1000)
      }
    }

    raf.current = requestAnimationFrame(step)
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current)
    }
  }, [reduce, reset])

  const statusText =
    status === 'won'
      ? `Reached the goal in ${elapsed.toFixed(1)} seconds.`
      : status === 'lost'
        ? 'Fell into a trap — back to the start.'
        : 'Rolling.'

  return (
    <div className={className}>
      <div className="mx-auto flex max-w-md flex-col items-center">
        <div
          ref={boardRef}
          className="w-full max-w-[400px] transition-transform duration-200 ease-out will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW} ${VIEW}`}
            className="w-full touch-none select-none rounded-2xl"
            role="application"
            aria-label="Tilt labyrinth. Move the pointer, or hold the arrow keys, to tip the board and roll the ball from the corner to the goal while avoiding the holes. Press R to reset."
            tabIndex={0}
            onPointerMove={onPointerMove}
            onPointerLeave={onPointerLeave}
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            style={{ cursor: 'crosshair', outline: 'none' }}
          >
            <defs>
              <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#2b2620" />
                <stop offset="100%" stopColor="#17140f" />
              </linearGradient>
              <linearGradient id={`${uid}-rail`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5a5142" />
                <stop offset="55%" stopColor="#3b3429" />
                <stop offset="100%" stopColor="#241f18" />
              </linearGradient>
              <radialGradient id={`${uid}-hole`} cx="38%" cy="34%" r="72%">
                <stop offset="0%" stopColor="#000" />
                <stop offset="70%" stopColor="#050505" />
                <stop offset="100%" stopColor="#1b1813" />
              </radialGradient>
              <radialGradient id={`${uid}-ball`} cx="36%" cy="30%" r="75%">
                <stop offset="0%" stopColor="#fafafa" />
                <stop offset="38%" stopColor="#cfd2d6" />
                <stop offset="78%" stopColor="#8b9096" />
                <stop offset="100%" stopColor="#53585e" />
              </radialGradient>
            </defs>

            {/* Wooden floor */}
            <rect x="0" y="0" width={VIEW} height={VIEW} rx="18" fill={`url(#${uid}-wood)`} />
            {/* subtle grain */}
            {Array.from({ length: 9 }).map((_, i) => (
              <line
                key={i}
                x1="10"
                y1={24 + i * 38}
                x2={VIEW - 10}
                y2={24 + i * 38 + (i % 2 ? 4 : -3)}
                stroke="#ffffff"
                strokeOpacity={0.03}
                strokeWidth="1"
              />
            ))}

            {/* Trap holes */}
            {TRAPS.map((t, i) => (
              <g key={i}>
                <circle cx={t.x} cy={t.y} r={HR + 2} fill="#000" opacity="0.55" />
                <circle cx={t.x} cy={t.y} r={HR} fill={`url(#${uid}-hole)`} />
                <circle cx={t.x} cy={t.y} r={HR} fill="none" stroke="#000" strokeOpacity="0.6" strokeWidth="1.5" />
              </g>
            ))}

            {/* Goal hole — ringed in lime */}
            <g>
              <circle cx={GOAL.x} cy={GOAL.y} r={HR + 5} fill="#DCF87C" opacity="0.14" />
              <circle cx={GOAL.x} cy={GOAL.y} r={HR} fill={`url(#${uid}-hole)`} />
              <circle cx={GOAL.x} cy={GOAL.y} r={HR} fill="none" stroke="#DCF87C" strokeOpacity="0.85" strokeWidth="2" />
            </g>

            {/* Start marker */}
            <circle cx={START.x} cy={START.y} r={R + 4} fill="none" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.5" strokeDasharray="3 4" />

            {/* Walls (raised rails) */}
            {WALLS.map((w, i) => (
              <g key={i}>
                <rect x={w.x} y={w.y} width={w.w} height={w.h} rx={Math.min(6, w.w / 2, w.h / 2)} fill={`url(#${uid}-rail)`} />
                <rect
                  x={w.x + 1}
                  y={w.y + 1}
                  width={Math.max(0, w.w - 2)}
                  height={Math.max(0, w.h / 2)}
                  rx={3}
                  fill="#ffffff"
                  opacity="0.06"
                />
              </g>
            ))}

            {/* The ball */}
            <g ref={ballRef} transform={`translate(${START.x} ${START.y})`}>
              <ellipse cx="2.5" cy={R - 1} rx={R * 0.9} ry={R * 0.45} fill="#000" opacity="0.4" />
              <circle r={R} fill={`url(#${uid}-ball)`} />
              <circle ref={shineRef} cx="-3" cy="-4" r={R * 0.34} fill="#ffffff" opacity="0.85" />
            </g>

            {/* Win / loss flash */}
            {flash && (
              <circle
                key={flash.at}
                cx={flash.kind === 'won' ? GOAL.x : pos.current.x}
                cy={flash.kind === 'won' ? GOAL.y : pos.current.y}
                r={HR}
                fill="none"
                stroke={flash.kind === 'won' ? '#DCF87C' : '#f0603a'}
                strokeWidth="3"
                style={
                  reduce
                    ? { opacity: 0.9 }
                    : {
                        transformOrigin: `${flash.kind === 'won' ? GOAL.x : pos.current.x}px ${flash.kind === 'won' ? GOAL.y : pos.current.y}px`,
                        animation: 'labyrinth-flash 560ms ease-out forwards',
                      }
                }
              />
            )}
          </svg>
        </div>

        {/* Readout + controls */}
        <div className="mt-6 flex w-full items-center justify-between gap-4">
          <dl className="flex gap-6 tabular-nums">
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/35">Time</dt>
              <dd className="mt-0.5 text-lg font-semibold text-white/90">{elapsed.toFixed(1)}s</dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/35">Falls</dt>
              <dd className="mt-0.5 text-lg font-semibold text-white/90">{falls}</dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/35">Best</dt>
              <dd className="mt-0.5 text-lg font-semibold text-[#DCF87C]">{best === null ? '—' : `${best.toFixed(1)}s`}</dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={() => reset(true)}
            className="rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-medium text-white/80 transition-colors hover:border-white/30 hover:text-white"
          >
            Reset
          </button>
        </div>

        <p className="mt-3 w-full text-xs leading-relaxed text-white/40">
          Lean the board with the pointer, or hold the arrow keys. Guide the bearing from the dashed corner to the lime
          goal without dropping it down a hole.
        </p>

        <p className="sr-only" role="status" aria-live="polite">
          {statusText}
        </p>
      </div>
    </div>
  )
}
