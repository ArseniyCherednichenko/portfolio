import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

// FactMark — a generative mark drawn as a pure function of the real fast facts.
//
// This is the first GENERATIVE instrument tied to the person rather than to
// abstract art: every mark element is derived from an actual FAST_FACT, so the
// whole glyph is a deterministic fingerprint of who Arseniy is on paper. The
// point is honesty, not spectacle — there is no `Math.random` and no wall
// clock anywhere in the drawing. The same set of facts always paints the exact
// same mark, so a visitor can reload the page and watch it come back
// identical. Toggling a fact off is the only way the shape changes, and it
// changes the same way every time, because each fact contributes a fixed,
// hashed position to the ring. Nothing here claims anything — it is the facts
// already printed on the page, drawn as a shape instead of a list.

// --- FNV-1a string hash → unsigned 32-bit. Same helper the posters use. ---
function hash(str: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// --- mulberry32: tiny, fast, deterministic. The site's standard seeded RNG. ---
function mulberry32(seed: number) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface MarkFact {
  /** The fact label, e.g. "Based in". */
  label: string
  /** The fact value, e.g. "Berlin, Germany". */
  value: string
}

interface Node {
  label: string
  value: string
  x: number
  y: number
  r: number
}

const TAU = Math.PI * 2
const CENTER = 110
const R_MIN = 40
const R_MAX = 92

// Build the node ring from the included facts. Each fact's distance from the
// centre is a fixed function of its own hash, so a given fact always sits at the
// same radius; the angle is its index around the ring, so dropping a fact
// re-balances the shape deterministically rather than randomly.
function buildNodes(facts: MarkFact[]): Node[] {
  const n = facts.length
  return facts.map((f, i) => {
    const h = hash(`${f.label}=${f.value}`)
    const t = (h % 100000) / 100000
    const radius = R_MIN + t * (R_MAX - R_MIN)
    const angle = -Math.PI / 2 + (i / Math.max(1, n)) * TAU
    return {
      label: f.label,
      value: f.value,
      x: CENTER + Math.cos(angle) * radius,
      y: CENTER + Math.sin(angle) * radius,
      r: 2.6 + (h % 7) * 0.22,
    }
  })
}

// Closed Catmull-Rom spline through the nodes, emitted as cubic béziers. A
// seeded tension keeps the curve organic without ever being random — the
// tension itself is drawn from the combined seed, so the same facts give the
// same roundness every time.
function splinePath(nodes: Node[], tension: number): string {
  const n = nodes.length
  if (n === 0) return ''
  if (n === 1) return ''
  if (n === 2) {
    const [a, b] = nodes
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} L ${b.x.toFixed(2)} ${b.y.toFixed(2)}`
  }
  const k = (1 - tension) / 6
  let d = `M ${nodes[0].x.toFixed(2)} ${nodes[0].y.toFixed(2)}`
  for (let i = 0; i < n; i++) {
    const p0 = nodes[(i - 1 + n) % n]
    const p1 = nodes[i]
    const p2 = nodes[(i + 1) % n]
    const p3 = nodes[(i + 2) % n]
    const c1x = p1.x + (p2.x - p0.x) * k
    const c1y = p1.y + (p2.y - p0.y) * k
    const c2x = p2.x - (p3.x - p1.x) * k
    const c2y = p2.y - (p3.y - p1.y) * k
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return `${d} Z`
}

function toHex(n: number): string {
  return `0x${n.toString(16).padStart(8, '0')}`
}

export function FactMark({ facts }: { facts: readonly MarkFact[] }) {
  const reduce = useReducedMotion()
  // Every fact is in by default — that all-facts mark is the honest one, the
  // true fingerprint. The toggles exist only to show how each fact shapes it.
  const [on, setOn] = useState<readonly boolean[]>(() => facts.map(() => true))

  const included = useMemo(
    () => facts.filter((_, i) => on[i]).map((f) => ({ label: f.label, value: f.value })),
    [facts, on],
  )

  const seed = useMemo(
    () => hash(included.map((f) => `${f.label}=${f.value}`).join('\n')),
    [included],
  )

  const { nodes, path, spokes } = useMemo(() => {
    const ns = buildNodes(included)
    const rng = mulberry32(seed)
    // One seeded draw for the spline tension — deterministic per fact set.
    const tension = 0.12 + rng() * 0.22
    return {
      nodes: ns,
      path: splinePath(ns, tension),
      spokes: ns,
    }
  }, [included, seed])

  const count = included.length
  const allOn = on.every(Boolean)

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] md:items-center">
      {/* THE MARK */}
      <div className="relative mx-auto w-full max-w-[360px]">
        <svg
          viewBox="0 0 220 220"
          className="w-full"
          role="img"
          aria-label={`A generative mark drawn from ${count} of Arseniy's fast facts. Seed ${toHex(seed)}.`}
        >
          {/* faint orbit rings — static, the frame the facts hang on */}
          {[34, 62, 90].map((r) => (
            <circle
              key={r}
              cx={CENTER}
              cy={CENTER}
              r={r}
              fill="none"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth={1}
            />
          ))}
          {/* crosshair through the centre */}
          <line x1={CENTER} y1={14} x2={CENTER} y2={206} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
          <line x1={14} y1={CENTER} x2={206} y2={CENTER} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />

          {/* spokes from centre to each node */}
          {spokes.map((nd, i) => (
            <line
              key={`${nd.label}-spoke`}
              x1={CENTER}
              y1={CENTER}
              x2={nd.x}
              y2={nd.y}
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={0.75}
              style={reduce ? undefined : { opacity: 0 }}
            >
              {!reduce && (
                <animate
                  attributeName="opacity"
                  from="0"
                  to="1"
                  dur="0.4s"
                  begin={`${0.05 * i}s`}
                  fill="freeze"
                />
              )}
            </line>
          ))}

          {/* the mark itself — the closed spline through the facts */}
          {path && (
            <motion.path
              key={seed}
              d={path}
              fill="rgba(220,248,124,0.06)"
              stroke="#DCF87C"
              strokeWidth={1.6}
              strokeLinejoin="round"
              initial={reduce ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
              animate={reduce ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
              transition={{ duration: reduce ? 0.3 : 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
          )}

          {/* nodes — one dot per included fact */}
          {nodes.map((nd, i) => (
            <motion.circle
              key={`${nd.label}-node`}
              cx={nd.x}
              cy={nd.y}
              r={nd.r}
              fill="#DCF87C"
              initial={reduce ? { opacity: 0 } : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                duration: reduce ? 0.3 : 0.4,
                delay: reduce ? 0 : 0.2 + i * 0.05,
                ease: [0.16, 1, 0.3, 1],
              }}
              style={{ transformOrigin: `${nd.x}px ${nd.y}px` }}
            />
          ))}

          {/* centre point */}
          <circle cx={CENTER} cy={CENTER} r={2} fill="rgba(255,255,255,0.5)" />

          {count === 0 && (
            <text
              x={CENTER}
              y={CENTER + 28}
              textAnchor="middle"
              fill="rgba(255,255,255,0.35)"
              fontSize="9"
            >
              turn a fact back on
            </text>
          )}
        </svg>

        {/* seed readout — the proof it is derived, not random */}
        <div className="mt-2 flex items-center justify-center gap-3 font-mono text-[11px] tabular-nums text-white/35">
          <span>seed {toHex(seed)}</span>
          <span aria-hidden className="text-white/15">·</span>
          <span>
            {count} {count === 1 ? 'fact' : 'facts'}
          </span>
        </div>
      </div>

      {/* THE CONTROLS + THESIS */}
      <div>
        <p className="text-sm leading-relaxed text-white/60">
          Every line of this mark is one of the facts above, placed by a hash of its own text. There is
          no randomness in it — reload the page and the shape comes back exactly the same. It is a
          fingerprint, not a decoration.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {facts.map((f, i) => {
            const active = on[i]
            return (
              <button
                key={f.label}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setOn((prev) => prev.map((v, j) => (j === i ? !v : v)))
                }
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black ${
                  active
                    ? 'border-[#DCF87C]/50 bg-[#DCF87C]/10 text-[#DCF87C]'
                    : 'border-white/10 bg-transparent text-white/40 hover:border-white/25 hover:text-white/70'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-white/40">
          <button
            type="button"
            onClick={() => setOn(facts.map(() => true))}
            disabled={allOn}
            className="rounded-md font-semibold text-white/55 transition-colors hover:text-[#DCF87C] disabled:cursor-not-allowed disabled:text-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
          >
            Reset to all facts
          </button>
          <span className="text-white/30">
            The all-facts mark is the real one — the rest just shows how each fact pulls on it.
          </span>
        </div>
      </div>
    </div>
  )
}
