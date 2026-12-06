import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

// A bagatelle — the table-top pinball machine, the loud cousin of the Labyrinth.
// Where the Labyrinth asks you to steer a ball you never touch by leaning the
// whole board, this one is the opposite reflex: the ball is thrown fast and your
// only job is to hit it back at the exact instant it falls past a flipper. One
// toy is about patience, the other about timing, and together they are the two
// halves of ball-and-gravity play.
//
// It is also the first toy here with a thrown ball under real gravity rather than
// a tilt-aimed one, and the first with moving collision surfaces — the flippers
// are line segments that pivot, and when one swings up into the ball it adds its
// own surface velocity to the kick, so a late flick launches the ball harder than
// a held one, exactly as a real flipper does.
//
// The physics is one honest model used for everything. Every wall, rail, slingshot
// and flipper is a capsule — a line segment with a radius — and a collision is the
// nearest point on that segment to the ball's centre: push the ball out along the
// normal and reflect its velocity into it with a restitution. Bumpers are circles
// resolved the same way but with a kick impulse and a score. The ball integrates a
// constant downward gravity under a light air drag, its speed capped below the
// thinnest gap per frame and each step split into four substeps so a fast ball can
// never tunnel through a rail. The plunger is a charge you build by holding, and a
// flipper is an angle eased toward its rest or raised target; its angular velocity
// at the contact point is what it hands the ball.
//
// Built as inline SVG whose ball, highlight and both flippers are written straight
// into the DOM each frame off the animation loop, so the fast-moving parts never
// pass through React — only the score, the ball count and the game-over line (an
// aria-live status) re-render, at a throttle. Keyboard-first (the flippers are the
// arrow keys, the plunger the space bar) with on-screen buttons underneath so it is
// equally playable by pointer and touch.
//
// Reduced motion: the launch is instant rather than a charged spring and the
// bumper and flipper flashes become quiet holds, but the ball still flies and the
// flippers still swing, because that is the whole toy.

interface PinballProps {
  className?: string
}

// ---- Geometry (SVG user units; the table is W×H) --------------------------
const W = 260
const H = 380
const R = 8 // ball radius
const WR = 5 // wall / rail radius (half-thickness)
const FR = 6 // flipper radius (half-thickness)

const LIME = '#DCF87C'

interface Vec {
  x: number
  y: number
}
// A capsule wall: segment a→b with radius WR. `sling` marks a slingshot (bouncier,
// adds a small score); everything else is a plain rail.
interface Seg {
  a: Vec
  b: Vec
  sling?: boolean
}

const DIVIDER_X = 224 // wall between the play field and the plunger lane
const LANE_X = 240 // centre of the plunger lane

const WALLS: Seg[] = [
  // outer border
  { a: { x: 8, y: 40 }, b: { x: 8, y: 356 } }, // left
  { a: { x: 252, y: 30 }, b: { x: 252, y: 356 } }, // right (outside the lane)
  // sloped ceiling — deflects a launched ball down and to the left into play
  { a: { x: 252, y: 16 }, b: { x: 30, y: 36 } },
  { a: { x: 30, y: 36 }, b: { x: 8, y: 54 } },
  // divider between play field and plunger lane
  { a: { x: DIVIDER_X, y: 74 }, b: { x: DIVIDER_X, y: 356 } },
  // inlane guides funnelling the ball toward the flippers
  { a: { x: 8, y: 300 }, b: { x: 66, y: 338 } },
  { a: { x: DIVIDER_X, y: 300 }, b: { x: 194, y: 338 } },
  // slingshots above each flipper
  { a: { x: 40, y: 252 }, b: { x: 74, y: 300 }, sling: true },
  { a: { x: 192, y: 252 }, b: { x: 158, y: 300 }, sling: true },
]

interface Bumper {
  c: Vec
  r: number
}
const BUMPERS: Bumper[] = [
  { c: { x: 86, y: 128 }, r: 17 },
  { c: { x: 162, y: 116 }, r: 15 },
  { c: { x: 128, y: 184 }, r: 15 },
]

// ---- Flippers (moving capsules) -------------------------------------------
interface Flipper {
  pivot: Vec
  len: number
  rest: number // radians, rest angle (measured from +x, +y down)
  active: number // radians, raised angle
}
const FLIP_L: Flipper = { pivot: { x: 78, y: 330 }, len: 48, rest: 0.44, active: -0.56 }
const FLIP_R: Flipper = { pivot: { x: 182, y: 330 }, len: 48, rest: Math.PI - 0.44, active: Math.PI + 0.56 }

// ---- Physics constants -----------------------------------------------------
const GRAV = 760 // downward accel, units/s²
const DRAG = 0.35 // air drag: v *= e^(-DRAG·dt)
const MAXV = 520 // speed cap (< gap/fps with 4 substeps, so no tunnelling)
const REST_WALL = 0.46 // plain rail restitution
const REST_SLING = 0.78 // slingshots throw the ball back
const SLING_KICK = 150 // extra impulse off a slingshot
const BUMP_REST = 0.5
const BUMP_KICK = 230 // bumpers punch hard
const FLIP_REST = 0.5
const FLIP_SPEED = 34 // how fast a flipper eases to its target angle (1/s)
const LAUNCH_MIN = 230
const LAUNCH_MAX = 690
const SERVE: Vec = { x: LANE_X, y: 348 }

function tip(f: Flipper, angle: number): Vec {
  return { x: f.pivot.x + f.len * Math.cos(angle), y: f.pivot.y + f.len * Math.sin(angle) }
}

// Nearest point on segment a→b to point p.
function nearestOnSeg(p: Vec, a: Vec, b: Vec): Vec {
  const abx = b.x - a.x
  const aby = b.y - a.y
  const len2 = abx * abx + aby * aby
  if (len2 === 0) return { x: a.x, y: a.y }
  let t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2
  t = Math.max(0, Math.min(1, t))
  return { x: a.x + abx * t, y: a.y + aby * t }
}

export function Pinball({ className }: PinballProps) {
  const reduce = useReducedMotion()
  const uid = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const ballRef = useRef<SVGGElement>(null)
  const shineRef = useRef<SVGCircleElement>(null)
  const flipLRef = useRef<SVGGElement>(null)
  const flipRRef = useRef<SVGGElement>(null)
  const plungerRef = useRef<SVGRectElement>(null)

  // Physics state lives in refs, off the React render path.
  const pos = useRef<Vec>({ ...SERVE })
  const vel = useRef<Vec>({ x: 0, y: 0 })
  const served = useRef(true) // ball resting on the plunger, awaiting launch
  const charging = useRef(false)
  const charge = useRef(0) // 0..1 plunger tension
  const angL = useRef(FLIP_L.rest)
  const angR = useRef(FLIP_R.rest)
  const upL = useRef(false)
  const upR = useRef(false)
  const ballsRef = useRef(3)
  const scoreRef = useRef(0)
  const over = useRef(false)
  const raf = useRef<number | null>(null)

  const [score, setScore] = useState(0)
  const [balls, setBalls] = useState(3)
  const [best, setBest] = useState(0)
  const [gameOver, setGameOver] = useState(false)
  const [flash, setFlash] = useState<null | { x: number; y: number; at: number; kind: 'bump' | 'sling' }>(null)

  const serve = useCallback(() => {
    pos.current = { ...SERVE }
    vel.current = { x: 0, y: 0 }
    served.current = true
    charge.current = 0
    charging.current = false
  }, [])

  const newGame = useCallback(() => {
    ballsRef.current = 3
    scoreRef.current = 0
    over.current = false
    setScore(0)
    setBalls(3)
    setGameOver(false)
    setFlash(null)
    serve()
  }, [serve])

  // Launch the ball out of the plunger lane at the charged speed.
  const launch = useCallback(() => {
    if (!served.current || over.current) return
    const c = reduce ? 0.7 : charge.current
    vel.current = { x: 0, y: -(LAUNCH_MIN + (LAUNCH_MAX - LAUNCH_MIN) * c) }
    served.current = false
    charging.current = false
    charge.current = 0
  }, [reduce])

  // ---- Input ---------------------------------------------------------------
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const k = e.key
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
        e.preventDefault()
        upL.current = true
      } else if (k === 'ArrowRight' || k === 'l' || k === 'L') {
        e.preventDefault()
        upR.current = true
      } else if (k === ' ' || k === 'Spacebar') {
        e.preventDefault()
        if (over.current) {
          newGame()
        } else if (served.current && !reduce) {
          charging.current = true
        } else if (served.current && reduce) {
          launch()
        }
      } else if (k === 'r' || k === 'R') {
        e.preventDefault()
        newGame()
      }
    },
    [launch, newGame, reduce]
  )

  const onKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      const k = e.key
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') upL.current = false
      else if (k === 'ArrowRight' || k === 'l' || k === 'L') upR.current = false
      else if ((k === ' ' || k === 'Spacebar') && charging.current) launch()
    },
    [launch]
  )

  // On-screen controls (pointer / touch).
  const pressLeft = useCallback((down: boolean) => {
    upL.current = down
  }, [])
  const pressRight = useCallback((down: boolean) => {
    upR.current = down
  }, [])
  const plungerDown = useCallback(() => {
    if (over.current) {
      newGame()
      return
    }
    if (served.current) {
      if (reduce) launch()
      else charging.current = true
    }
  }, [launch, newGame, reduce])
  const plungerUp = useCallback(() => {
    if (charging.current) launch()
  }, [launch])

  // ---- The animation loop --------------------------------------------------
  useEffect(() => {
    let last = performance.now()
    let lastReadout = 0

    const resolveCapsule = (a: Vec, b: Vec, radius: number, rest: number): Vec | null => {
      const q = nearestOnSeg(pos.current, a, b)
      let dx = pos.current.x - q.x
      let dy = pos.current.y - q.y
      let dist = Math.hypot(dx, dy)
      const min = R + radius
      if (dist >= min) return null
      if (dist === 0) {
        dx = 0
        dy = -1
        dist = 0.0001
      }
      const nx = dx / dist
      const ny = dy / dist
      const pen = min - dist
      pos.current.x += nx * pen
      pos.current.y += ny * pen
      const vn = vel.current.x * nx + vel.current.y * ny
      if (vn < 0) {
        vel.current.x -= (1 + rest) * vn * nx
        vel.current.y -= (1 + rest) * vn * ny
      }
      return { x: nx, y: ny }
    }

    const step = (now: number) => {
      raf.current = requestAnimationFrame(step)
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now

      // Build the plunger charge while held.
      if (charging.current && served.current) {
        charge.current = Math.min(1, charge.current + dt / 0.9)
      }

      // Ease the flippers toward their targets; remember angular velocity.
      const prevL = angL.current
      const prevR = angR.current
      const eL = 1 - Math.exp(-FLIP_SPEED * dt)
      const eR = eL
      angL.current += ((upL.current ? FLIP_L.active : FLIP_L.rest) - angL.current) * eL
      angR.current += ((upR.current ? FLIP_R.active : FLIP_R.rest) - angR.current) * eR
      const omegaL = dt > 0 ? (angL.current - prevL) / dt : 0
      const omegaR = dt > 0 ? (angR.current - prevR) / dt : 0

      if (!served.current && !over.current) {
        const SUB = 4
        const h = dt / SUB
        for (let s = 0; s < SUB; s++) {
          vel.current.y += GRAV * h
          const fr = Math.exp(-DRAG * h)
          vel.current.x *= fr
          vel.current.y *= fr
          const sp = Math.hypot(vel.current.x, vel.current.y)
          if (sp > MAXV) {
            const k = MAXV / sp
            vel.current.x *= k
            vel.current.y *= k
          }
          pos.current.x += vel.current.x * h
          pos.current.y += vel.current.y * h

          // Static rails + slingshots.
          for (const wseg of WALLS) {
            const n = resolveCapsule(wseg.a, wseg.b, WR, wseg.sling ? REST_SLING : REST_WALL)
            if (n && wseg.sling) {
              vel.current.x += n.x * SLING_KICK
              vel.current.y += n.y * SLING_KICK
              scoreRef.current += 25
              setFlash({ x: pos.current.x, y: pos.current.y, at: now, kind: 'sling' })
            }
          }

          // Bumpers (circles).
          for (const bm of BUMPERS) {
            let dx = pos.current.x - bm.c.x
            let dy = pos.current.y - bm.c.y
            let dist = Math.hypot(dx, dy)
            const min = R + bm.r
            if (dist < min) {
              if (dist === 0) {
                dx = 0
                dy = -1
                dist = 0.0001
              }
              const nx = dx / dist
              const ny = dy / dist
              pos.current.x += nx * (min - dist)
              pos.current.y += ny * (min - dist)
              const vn = vel.current.x * nx + vel.current.y * ny
              if (vn < 0) {
                vel.current.x -= (1 + BUMP_REST) * vn * nx
                vel.current.y -= (1 + BUMP_REST) * vn * ny
              }
              vel.current.x += nx * BUMP_KICK
              vel.current.y += ny * BUMP_KICK
              scoreRef.current += 100
              setFlash({ x: bm.c.x, y: bm.c.y, at: now, kind: 'bump' })
            }
          }

          // Flippers (moving capsules): resolve, then hand over surface velocity.
          const flippers: Array<[Flipper, number, number]> = [
            [FLIP_L, angL.current, omegaL],
            [FLIP_R, angR.current, omegaR],
          ]
          for (const [f, angle, omega] of flippers) {
            const b = tip(f, angle)
            const q = nearestOnSeg(pos.current, f.pivot, b)
            let dx = pos.current.x - q.x
            let dy = pos.current.y - q.y
            let dist = Math.hypot(dx, dy)
            const min = R + FR
            if (dist < min) {
              if (dist === 0) {
                dx = 0
                dy = -1
                dist = 0.0001
              }
              const nx = dx / dist
              const ny = dy / dist
              pos.current.x += nx * (min - dist)
              pos.current.y += ny * (min - dist)
              const vn = vel.current.x * nx + vel.current.y * ny
              if (vn < 0) {
                vel.current.x -= (1 + FLIP_REST) * vn * nx
                vel.current.y -= (1 + FLIP_REST) * vn * ny
              }
              // Surface velocity at the contact point = omega × r (2D).
              const rx = q.x - f.pivot.x
              const ry = q.y - f.pivot.y
              const svx = -omega * ry
              const svy = omega * rx
              const svn = svx * nx + svy * ny
              if (svn > 0) {
                vel.current.x += nx * svn
                vel.current.y += ny * svn
              }
            }
          }
        }

        // Keep the ball on the table (belt-and-braces against a bad frame).
        if (pos.current.x < -20 || pos.current.x > W + 20) pos.current.x = Math.max(12, Math.min(W - 12, pos.current.x))

        // Drain: fell past the flippers.
        if (pos.current.y > H - 6) {
          ballsRef.current -= 1
          setBalls(ballsRef.current)
          setScore(scoreRef.current)
          if (ballsRef.current <= 0) {
            over.current = true
            setGameOver(true)
            setBest((prev) => Math.max(prev, scoreRef.current))
          } else {
            serve()
          }
        }
      }

      // ---- Write the fast-moving parts straight to the DOM -----------------
      const g = ballRef.current
      if (g) g.setAttribute('transform', `translate(${pos.current.x.toFixed(2)} ${pos.current.y.toFixed(2)})`)
      const shine = shineRef.current
      if (shine && !reduce) {
        const sp = Math.hypot(vel.current.x, vel.current.y)
        shine.setAttribute('cx', (-vel.current.x / Math.max(1, sp) * 2.4).toFixed(2))
        shine.setAttribute('cy', (-3 - (vel.current.y / Math.max(1, sp)) * 2.4).toFixed(2))
      }
      const fl = flipLRef.current
      if (fl) fl.setAttribute('transform', `rotate(${((angL.current * 180) / Math.PI).toFixed(2)} ${FLIP_L.pivot.x} ${FLIP_L.pivot.y})`)
      const fr2 = flipRRef.current
      if (fr2) fr2.setAttribute('transform', `rotate(${((angR.current * 180) / Math.PI).toFixed(2)} ${FLIP_R.pivot.x} ${FLIP_R.pivot.y})`)

      // Plunger spring indicator (served ball only).
      const pl = plungerRef.current
      if (pl) {
        const pct = served.current ? charge.current : 0
        pl.setAttribute('height', (6 + pct * 26).toFixed(2))
        pl.setAttribute('y', (356 - (6 + pct * 26)).toFixed(2))
      }

      // Throttled readouts.
      if (now - lastReadout > 90) {
        lastReadout = now
        if (scoreRef.current !== score) setScore(scoreRef.current)
      }
    }

    raf.current = requestAnimationFrame(step)
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current)
    }
    // score is read only to avoid redundant setState; the loop is otherwise stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, serve])

  const statusText = gameOver
    ? `Game over. Final score ${score}.`
    : `Ball ${Math.max(1, balls)} of 3. Score ${score}.`

  return (
    <div className={className}>
      <div className="mx-auto flex max-w-sm flex-col items-center">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full max-w-[300px] touch-none select-none rounded-2xl"
          role="application"
          aria-label="Pinball. Hold the space bar to charge the plunger and release to launch. The left and right arrow keys work the flippers. Press R for a new game."
          tabIndex={0}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          style={{ outline: 'none' }}
        >
          <defs>
            <linearGradient id={`${uid}-field`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#141922" />
              <stop offset="100%" stopColor="#0a0d12" />
            </linearGradient>
            <linearGradient id={`${uid}-rail`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6b7686" />
              <stop offset="100%" stopColor="#2b323c" />
            </linearGradient>
            <radialGradient id={`${uid}-bump`} cx="38%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#3a4454" />
              <stop offset="70%" stopColor="#1b222c" />
              <stop offset="100%" stopColor="#0c1016" />
            </radialGradient>
            <radialGradient id={`${uid}-ball`} cx="36%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#fafafa" />
              <stop offset="40%" stopColor="#cfd2d6" />
              <stop offset="80%" stopColor="#888e95" />
              <stop offset="100%" stopColor="#4e535a" />
            </radialGradient>
          </defs>

          {/* Playfield */}
          <rect x="0" y="0" width={W} height={H} rx="16" fill={`url(#${uid}-field)`} />
          {/* Lane shading */}
          <rect x={DIVIDER_X + WR} y="74" width={252 - DIVIDER_X - WR} height={282} fill="#ffffff" opacity="0.02" />

          {/* Bumpers */}
          {BUMPERS.map((bm, i) => (
            <g key={i}>
              <circle cx={bm.c.x} cy={bm.c.y} r={bm.r + 3} fill={LIME} opacity="0.08" />
              <circle cx={bm.c.x} cy={bm.c.y} r={bm.r} fill={`url(#${uid}-bump)`} stroke={LIME} strokeOpacity="0.5" strokeWidth="1.5" />
              <circle cx={bm.c.x} cy={bm.c.y} r={bm.r * 0.4} fill={LIME} opacity="0.35" />
            </g>
          ))}

          {/* Rails + slingshots */}
          {WALLS.map((wseg, i) => (
            <line
              key={i}
              x1={wseg.a.x}
              y1={wseg.a.y}
              x2={wseg.b.x}
              y2={wseg.b.y}
              stroke={wseg.sling ? LIME : `url(#${uid}-rail)`}
              strokeOpacity={wseg.sling ? 0.85 : 1}
              strokeWidth={WR * 2}
              strokeLinecap="round"
            />
          ))}

          {/* Plunger lane spring */}
          <rect ref={plungerRef} x={LANE_X - 7} y={350} width="14" height="6" rx="3" fill={LIME} opacity="0.7" />

          {/* Flippers */}
          <g ref={flipLRef} transform={`rotate(${(FLIP_L.rest * 180) / Math.PI} ${FLIP_L.pivot.x} ${FLIP_L.pivot.y})`}>
            <rect x={FLIP_L.pivot.x} y={FLIP_L.pivot.y - FR} width={FLIP_L.len} height={FR * 2} rx={FR} fill="#e8edf2" />
            <circle cx={FLIP_L.pivot.x} cy={FLIP_L.pivot.y} r={FR + 1.5} fill="#aeb6c0" />
          </g>
          <g ref={flipRRef} transform={`rotate(${(FLIP_R.rest * 180) / Math.PI} ${FLIP_R.pivot.x} ${FLIP_R.pivot.y})`}>
            <rect x={FLIP_R.pivot.x} y={FLIP_R.pivot.y - FR} width={FLIP_R.len} height={FR * 2} rx={FR} fill="#e8edf2" />
            <circle cx={FLIP_R.pivot.x} cy={FLIP_R.pivot.y} r={FR + 1.5} fill="#aeb6c0" />
          </g>

          {/* Hit flash */}
          {flash && (
            <circle
              key={flash.at}
              cx={flash.x}
              cy={flash.y}
              r={flash.kind === 'bump' ? 20 : 12}
              fill="none"
              stroke={LIME}
              strokeWidth="2.5"
              style={
                reduce
                  ? { opacity: 0.5 }
                  : { transformOrigin: `${flash.x}px ${flash.y}px`, animation: 'pinball-flash 420ms ease-out forwards' }
              }
            />
          )}

          {/* The ball */}
          <g ref={ballRef} transform={`translate(${SERVE.x} ${SERVE.y})`}>
            <ellipse cx="2" cy={R - 1} rx={R * 0.9} ry={R * 0.4} fill="#000" opacity="0.4" />
            <circle r={R} fill={`url(#${uid}-ball)`} />
            <circle ref={shineRef} cx="-2.4" cy="-3" r={R * 0.34} fill="#ffffff" opacity="0.85" />
          </g>
        </svg>

        {/* Readout */}
        <div className="mt-6 flex w-full items-center justify-between gap-4">
          <dl className="flex gap-6 tabular-nums">
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/35">Score</dt>
              <dd className="mt-0.5 text-lg font-semibold text-white/90">{score.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/35">Balls</dt>
              <dd className="mt-0.5 text-lg font-semibold text-white/90">{Math.max(0, balls)}</dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/35">Best</dt>
              <dd className="mt-0.5 text-lg font-semibold text-[#DCF87C]">{best.toLocaleString()}</dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={newGame}
            className="rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-medium text-white/80 transition-colors hover:border-white/30 hover:text-white"
          >
            {gameOver ? 'New game' : 'Reset'}
          </button>
        </div>

        {/* On-screen controls for pointer / touch */}
        <div className="mt-4 grid w-full grid-cols-3 gap-2">
          <button
            type="button"
            aria-label="Left flipper"
            onPointerDown={(e) => {
              e.preventDefault()
              pressLeft(true)
            }}
            onPointerUp={() => pressLeft(false)}
            onPointerLeave={() => pressLeft(false)}
            onPointerCancel={() => pressLeft(false)}
            className="select-none rounded-xl border border-white/12 bg-white/[0.04] py-3 text-sm font-medium text-white/75 transition-colors active:border-[#DCF87C]/60 active:text-white"
          >
            Left
          </button>
          <button
            type="button"
            aria-label={gameOver ? 'New game' : 'Charge and launch the plunger'}
            onPointerDown={(e) => {
              e.preventDefault()
              plungerDown()
            }}
            onPointerUp={plungerUp}
            onPointerLeave={plungerUp}
            onPointerCancel={plungerUp}
            className="select-none rounded-xl border border-[#DCF87C]/30 bg-[#DCF87C]/10 py-3 text-sm font-semibold text-[#DCF87C] transition-colors active:bg-[#DCF87C]/20"
          >
            {gameOver ? 'Play' : 'Launch'}
          </button>
          <button
            type="button"
            aria-label="Right flipper"
            onPointerDown={(e) => {
              e.preventDefault()
              pressRight(true)
            }}
            onPointerUp={() => pressRight(false)}
            onPointerLeave={() => pressRight(false)}
            onPointerCancel={() => pressRight(false)}
            className="select-none rounded-xl border border-white/12 bg-white/[0.04] py-3 text-sm font-medium text-white/75 transition-colors active:border-[#DCF87C]/60 active:text-white"
          >
            Right
          </button>
        </div>

        <p className="mt-3 w-full text-xs leading-relaxed text-white/40">
          Hold the space bar (or the Launch button) to charge the plunger and release to fire. The left and right arrow
          keys flick the flippers. Hit the bumpers for 100, the slingshots for 25, and keep the ball off the drain.
        </p>

        <p className="sr-only" role="status" aria-live="polite">
          {statusText}
        </p>
      </div>
    </div>
  )
}
