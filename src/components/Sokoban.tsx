import { motion, useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'

// Sokoban — the warehouse puzzle, rebuilt as a real object you plan on.
//
// Distinct from everything else in the toys family. Simon is recall, Lights Out
// parity, Mastermind and Minesweeper deduction, tic-tac-toe perfect play, the
// slide puzzle order, 2048 merging, peg solitaire reduction — every one of them
// forgiving in its own way, a wrong move taken back for free. This is the one
// that is a game of foresight, because its central move is irreversible in the
// world of the puzzle: you can only ever push a box, never pull it, so a crate
// shoved into a corner or flat against a wall is stuck there for good. Clearing
// a level is less about the moves in front of you than the dead ends you have to
// see coming.
//
// Honest the two ways this family cares about:
//   • The rules are the real Sokoban rules, enforced through one step(): you
//     push a single box only when the cell beyond it is clear, never two at
//     once, never into a wall, and the board is only ever changed by one legal
//     move. Undo literally replays the move history backwards — it is not a
//     second, looser set of rules, just the real state one step earlier.
//   • The "fewest" is not a guess or the number of boxes. It is the true minimum
//     number of pushes that solves each level, found offline by an exhaustive
//     breadth-first search over the whole state space (player cell plus box
//     positions, pushes as the cost) and baked in here as the par. So the number
//     you are chasing is provably optimal, the same promise Lights Out makes.
//
// Built without canvas or image: a CSS grid of struck floor and raised walls,
// lime target rings, SVG crates and a marker for you, each box sliding a cell at
// a time by transform so a push never repaints the board. A real keyboard
// widget — the board is a focusable application region, arrows or WASD walk and
// push, U undoes, R resets — every move, the boxes-home count and the finish
// announced through a polite live region, with an on-screen pad for touch.
// Under reduced motion the slide drops: you and the crates jump to the new cell
// with no travel, and the puzzle plays identically.

interface SokobanProps {
  className?: string
}

// A level in standard Sokoban notation. `par` is the verified optimal push
// count (exhaustive BFS, offline). Keep par honest: it must match the glyphs.
interface LevelSpec {
  name: string
  rows: string[]
  par: number
}

const LEVELS: LevelSpec[] = [
  {
    name: 'Warm up',
    rows: ['######', '#    #', '#.$ .#', '# $@ #', '#    #', '######'],
    par: 4,
  },
  {
    name: 'The row',
    rows: ['#######', '#  .  #', '# $$$ #', '#  @  #', '#. .  #', '#######'],
    par: 7,
  },
  {
    name: 'The cross',
    rows: ['#######', '#  .  #', '# .$. #', '#  $  #', '# $@$ #', '#  .  #', '#######'],
    par: 7,
  },
]

interface ParsedLevel {
  w: number
  h: number
  walls: Set<number>
  targets: Set<number>
  floor: Set<number> // every non-wall cell, for rendering the recessed field
  player: number
  boxes: number[]
}

function parseLevel({ rows }: LevelSpec): ParsedLevel {
  const h = rows.length
  const w = Math.max(...rows.map((r) => r.length))
  const walls = new Set<number>()
  const targets = new Set<number>()
  const floor = new Set<number>()
  const boxes: number[] = []
  let player = 0
  for (let r = 0; r < h; r++) {
    const row = rows[r].padEnd(w, ' ')
    for (let c = 0; c < w; c++) {
      const ch = row[c]
      const idx = r * w + c
      if (ch === '#') {
        walls.add(idx)
        continue
      }
      floor.add(idx)
      if (ch === '.' || ch === '*' || ch === '+') targets.add(idx)
      if (ch === '$' || ch === '*') boxes.push(idx)
      if (ch === '@' || ch === '+') player = idx
    }
  }
  return { w, h, walls, targets, floor, player, boxes }
}

// A box carries a stable id so its slide animates as the same element moving,
// rather than one crate vanishing and another appearing a cell over.
interface Box {
  id: number
  pos: number
}

interface Snapshot {
  player: number
  boxes: Box[]
  moves: number
  pushes: number
}

const DIRS: Record<string, { d: -1 | 1; axis: 'h' | 'v' }> = {
  ArrowLeft: { d: -1, axis: 'h' },
  ArrowRight: { d: 1, axis: 'h' },
  ArrowUp: { d: -1, axis: 'v' },
  ArrowDown: { d: 1, axis: 'v' },
  a: { d: -1, axis: 'h' },
  d: { d: 1, axis: 'h' },
  w: { d: -1, axis: 'v' },
  s: { d: 1, axis: 'v' },
}

const BEST_KEY = 'sokoban-best-v1'

function loadBest(): (number | null)[] {
  try {
    const raw = localStorage.getItem(BEST_KEY)
    if (!raw) return LEVELS.map(() => null)
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      return LEVELS.map((_, i) => {
        const v = parsed[i]
        return typeof v === 'number' && Number.isFinite(v) ? v : null
      })
    }
  } catch {
    /* private mode or blocked storage — best is simply not remembered */
  }
  return LEVELS.map(() => null)
}

export function Sokoban({ className = '' }: SokobanProps) {
  const reduce = useReducedMotion()
  const id = useId()
  const boardRef = useRef<HTMLDivElement>(null)

  const [levelIndex, setLevelIndex] = useState(0)
  const level = LEVELS[levelIndex]
  const parsed = useMemo(() => parseLevel(level), [level])

  const [player, setPlayer] = useState(parsed.player)
  const [boxes, setBoxes] = useState<Box[]>(() =>
    parsed.boxes.map((pos, i) => ({ id: i, pos })),
  )
  const [moves, setMoves] = useState(0)
  const [pushes, setPushes] = useState(0)
  const historyRef = useRef<Snapshot[]>([])
  const [canUndo, setCanUndo] = useState(false)
  const [best, setBest] = useState<(number | null)[]>(() => LEVELS.map(() => null))
  const scoredRef = useRef(false)

  // Load remembered bests once, on the client only.
  useEffect(() => {
    setBest(loadBest())
  }, [])

  // Reset all dynamic state to the level's starting position.
  const resetLevel = useCallback(
    (p: ParsedLevel) => {
      setPlayer(p.player)
      setBoxes(p.boxes.map((pos, i) => ({ id: i, pos })))
      setMoves(0)
      setPushes(0)
      historyRef.current = []
      setCanUndo(false)
      scoredRef.current = false
    },
    [],
  )

  // When the level changes, re-seed from its parsed layout.
  useEffect(() => {
    resetLevel(parsed)
  }, [parsed, resetLevel])

  const boxSet = useMemo(() => new Set(boxes.map((b) => b.pos)), [boxes])
  const homeCount = useMemo(
    () => boxes.reduce((n, b) => n + (parsed.targets.has(b.pos) ? 1 : 0), 0),
    [boxes, parsed.targets],
  )
  const solved = boxes.length > 0 && homeCount === boxes.length

  // Record the best (fewest pushes) once per clear, and persist it per-browser.
  useEffect(() => {
    if (!solved || scoredRef.current) return
    scoredRef.current = true
    setBest((prev) => {
      const next = prev.slice()
      const cur = next[levelIndex]
      next[levelIndex] = cur === null ? pushes : Math.min(cur, pushes)
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(next))
      } catch {
        /* storage blocked — keep it in memory for this visit only */
      }
      return next
    })
  }, [solved, pushes, levelIndex])

  const { w, h } = parsed

  // One legal step in a direction. Walks into empty floor, or pushes a single
  // box when the cell beyond it is clear; anything else is a no-op. Every change
  // snapshots first, so Undo can replay the history exactly backwards.
  const step = useCallback(
    (axis: 'h' | 'v', d: -1 | 1) => {
      if (solved) return
      const delta = axis === 'h' ? d : d * w
      const np = player + delta
      // Guard horizontal wrap across a row edge.
      if (axis === 'h' && Math.floor(np / w) !== Math.floor(player / w)) return
      if (np < 0 || np >= w * h) return
      if (parsed.walls.has(np)) return

      const boxHere = boxes.find((b) => b.pos === np)
      if (boxHere) {
        const beyond = np + delta
        if (axis === 'h' && Math.floor(beyond / w) !== Math.floor(np / w)) return
        if (beyond < 0 || beyond >= w * h) return
        if (parsed.walls.has(beyond) || boxSet.has(beyond)) return
        historyRef.current.push({ player, boxes, moves, pushes })
        setBoxes((bs) => bs.map((b) => (b.id === boxHere.id ? { ...b, pos: beyond } : b)))
        setPlayer(np)
        setMoves((m) => m + 1)
        setPushes((p) => p + 1)
        setCanUndo(true)
        return
      }

      historyRef.current.push({ player, boxes, moves, pushes })
      setPlayer(np)
      setMoves((m) => m + 1)
      setCanUndo(true)
    },
    [solved, w, h, player, boxes, boxSet, parsed.walls, moves, pushes],
  )

  const undo = useCallback(() => {
    const prev = historyRef.current.pop()
    if (!prev) return
    setPlayer(prev.player)
    setBoxes(prev.boxes)
    setMoves(prev.moves)
    setPushes(prev.pushes)
    setCanUndo(historyRef.current.length > 0)
    scoredRef.current = false
  }, [])

  const restart = useCallback(() => resetLevel(parsed), [resetLevel, parsed])

  const goToLevel = useCallback((i: number) => {
    setLevelIndex((i + LEVELS.length) % LEVELS.length)
  }, [])

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (key === 'u') {
        e.preventDefault()
        undo()
        return
      }
      if (key === 'r') {
        e.preventDefault()
        restart()
        return
      }
      const dir = DIRS[key]
      if (dir) {
        e.preventDefault()
        step(dir.axis, dir.d)
      }
    },
    [step, undo, restart],
  )

  // Fixed cell size; the board is w*cell wide and centres itself. Small enough
  // that even the seven-wide levels sit inside a phone column.
  const cell = 42
  const gap = 4

  const announce = solved
    ? pushes === level.par
      ? `Solved in ${pushes} pushes — the fewest possible.`
      : `Solved in ${pushes} pushes. The fewest possible is ${level.par}.`
    : `${homeCount} of ${boxes.length} boxes home. ${pushes} ${pushes === 1 ? 'push' : 'pushes'} so far.`

  const bestHere = best[levelIndex]

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* Level tabs — a small, honest progression. */}
      <div role="tablist" aria-label="Pick a level" className="mb-5 flex gap-2">
        {LEVELS.map((lv, i) => {
          const selected = i === levelIndex
          return (
            <button
              key={lv.name}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => goToLevel(i)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                selected
                  ? 'border-[#DCF87C]/50 bg-[#DCF87C]/[0.08] text-[#DCF87C]'
                  : 'border-white/12 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white/80'
              }`}
            >
              {i + 1}. {lv.name}
            </button>
          )
        })}
      </div>

      {/* The board — a focusable application region so arrow keys reach it. */}
      <div
        ref={boardRef}
        role="application"
        aria-label={`Sokoban, level ${levelIndex + 1}: ${level.name}. Push every box onto a target. Use the arrow keys or W A S D to move, U to undo, R to reset.`}
        aria-describedby={`${id}-live`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="relative rounded-2xl outline-none ring-offset-2 ring-offset-[#0a0a0a] focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
        style={{ width: w * cell + (w - 1) * gap, height: h * cell + (h - 1) * gap }}
      >
        {/* Static field: walls, floor, targets. */}
        {Array.from({ length: w * h }, (_, idx) => {
          if (parsed.walls.has(idx)) {
            // Walls outside the playable field read as empty space, not blocks,
            // so the level shape stays legible; only walls touching floor are
            // drawn as raised panels.
            const touchesFloor = [idx - 1, idx + 1, idx - w, idx + w].some(
              (n) => n >= 0 && n < w * h && parsed.floor.has(n),
            )
            if (!touchesFloor) return null
          }
          const col = idx % w
          const row = Math.floor(idx / w)
          const left = col * (cell + gap)
          const top = row * (cell + gap)
          const isWall = parsed.walls.has(idx)
          const isTarget = parsed.targets.has(idx)
          return (
            <div
              key={idx}
              aria-hidden
              className="absolute"
              style={{ left, top, width: cell, height: cell }}
            >
              {isWall ? (
                <div
                  className="h-full w-full rounded-[7px]"
                  style={{
                    background:
                      'linear-gradient(160deg, rgba(255,255,255,0.09), rgba(255,255,255,0.02))',
                    border: '1px solid rgba(255,255,255,0.08)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
                  }}
                />
              ) : (
                <div
                  className="h-full w-full rounded-[7px]"
                  style={{
                    background: 'rgba(255,255,255,0.012)',
                    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.04)',
                  }}
                >
                  {isTarget && (
                    <div className="flex h-full w-full items-center justify-center">
                      <div
                        className="rounded-full"
                        style={{
                          width: cell * 0.34,
                          height: cell * 0.34,
                          border: '2px solid rgba(220,248,124,0.55)',
                          boxShadow: '0 0 10px rgba(220,248,124,0.25)',
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {/* Boxes — stable-id crates that slide a cell at a time. */}
        {boxes.map((b) => {
          const col = b.pos % w
          const row = Math.floor(b.pos / w)
          const home = parsed.targets.has(b.pos)
          return (
            <motion.div
              key={b.id}
              aria-hidden
              className="absolute left-0 top-0"
              style={{ width: cell, height: cell }}
              initial={false}
              animate={{ x: col * (cell + gap), y: row * (cell + gap) }}
              transition={
                reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 34 }
              }
            >
              <div
                className="flex h-full w-full items-center justify-center rounded-[8px]"
                style={{
                  margin: 2,
                  width: cell - 4,
                  height: cell - 4,
                  background: home
                    ? 'linear-gradient(160deg, #DCF87C, #c7e85f)'
                    : 'linear-gradient(160deg, rgba(220,248,124,0.16), rgba(220,248,124,0.06))',
                  border: `1.5px solid ${home ? '#DCF87C' : 'rgba(220,248,124,0.4)'}`,
                  boxShadow: home
                    ? '0 0 16px rgba(220,248,124,0.5), inset 0 1px 2px rgba(255,255,255,0.4)'
                    : 'inset 0 1px 1px rgba(255,255,255,0.08), inset 0 -4px 10px rgba(0,0,0,0.5)',
                }}
              >
                {/* A struck cross on the crate face — brand marks it, darker when home. */}
                <svg width={cell * 0.4} height={cell * 0.4} viewBox="0 0 24 24" aria-hidden>
                  <path
                    d="M4 4 L20 20 M20 4 L4 20"
                    stroke={home ? 'rgba(10,10,10,0.5)' : 'rgba(220,248,124,0.5)'}
                    strokeWidth={2.4}
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </motion.div>
          )
        })}

        {/* The player marker. */}
        <motion.div
          aria-hidden
          className="absolute left-0 top-0 flex items-center justify-center"
          style={{ width: cell, height: cell }}
          initial={false}
          animate={{
            x: (player % w) * (cell + gap),
            y: Math.floor(player / w) * (cell + gap),
          }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 32 }}
        >
          <div
            className="rounded-full"
            style={{
              width: cell * 0.5,
              height: cell * 0.5,
              background: 'radial-gradient(120% 120% at 32% 28%, #ffffff, #DCF87C 70%)',
              boxShadow: '0 0 14px rgba(220,248,124,0.6), inset 0 1px 2px rgba(255,255,255,0.7)',
              border: '1px solid rgba(255,255,255,0.5)',
            }}
          />
        </motion.div>

        {/* Win veil — a quiet confirmation, never blocking a reset. */}
        {solved && (
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl"
            style={{ background: 'rgba(10,10,10,0.55)' }}
          >
            <span className="font-display text-lg font-semibold tracking-tight text-[#DCF87C]">
              Level clear
            </span>
          </motion.div>
        )}
      </div>

      <p id={`${id}-live`} aria-live="polite" className="sr-only">
        {announce}
      </p>

      {/* Scoreboard: your pushes, the provable par, your best on this level. */}
      <div className="mt-7 flex items-center gap-7 text-center">
        <div>
          <div className="text-[0.65rem] font-semibold uppercase tracking-[0.28em] text-white/40">
            Pushes
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-white/90">
            {pushes}
          </div>
        </div>
        <div className="h-9 w-px bg-white/10" />
        <div>
          <div className="text-[0.65rem] font-semibold uppercase tracking-[0.28em] text-white/40">
            Fewest
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#DCF87C]">
            {level.par}
          </div>
        </div>
        <div className="h-9 w-px bg-white/10" />
        <div>
          <div className="text-[0.65rem] font-semibold uppercase tracking-[0.28em] text-white/40">
            Best
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-white/90">
            {bestHere ?? '—'}
          </div>
        </div>
      </div>

      <p className="mt-5 max-w-sm text-center text-[11px] leading-relaxed text-white/35">
        {solved
          ? pushes === level.par
            ? 'Every box home, in the fewest pushes there are. You can only push a box, never pull one, so the par is a real optimum found by exhaustive search.'
            : `Every box home. The fewest possible is ${level.par} — a crate only ever pushes, never pulls, so planning the dead ends is the game.`
          : 'Push every box onto a lime target. You can only push, never pull, and only one box at a time. Arrows or W A S D to move, U to undo, R to reset.'}
      </p>

      {/* On-screen controls — a touch pad plus undo/reset/next. */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-6">
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: 'repeat(3, 2.4rem)', gridTemplateRows: 'repeat(2, 2.4rem)' }}
        >
          <PadButton label="Up" col={2} row={1} onClick={() => step('v', -1)}>
            &uarr;
          </PadButton>
          <PadButton label="Left" col={1} row={2} onClick={() => step('h', -1)}>
            &larr;
          </PadButton>
          <PadButton label="Down" col={2} row={2} onClick={() => step('v', 1)}>
            &darr;
          </PadButton>
          <PadButton label="Right" col={3} row={2} onClick={() => step('h', 1)}>
            &rarr;
          </PadButton>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            className="rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-white/70 transition hover:border-[#DCF87C]/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={restart}
            className="rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-white/70 transition hover:border-[#DCF87C]/40 hover:text-white"
          >
            Reset
          </button>
          {solved && levelIndex < LEVELS.length - 1 && (
            <button
              type="button"
              onClick={() => goToLevel(levelIndex + 1)}
              className="rounded-full bg-[#DCF87C] px-4 py-1.5 text-xs font-semibold text-black transition hover:bg-[#e6ff8f]"
            >
              Next level
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// A directional pad button, placed on an explicit grid cell so the four arrows
// form the usual cross (up on the top row, the rest beneath it).
function PadButton({
  label,
  col,
  row,
  onClick,
  children,
}: {
  label: string
  col: number
  row: number
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={{ gridColumn: col, gridRow: row }}
      className="flex h-[2.4rem] w-[2.4rem] items-center justify-center rounded-lg border border-white/12 bg-white/[0.03] text-base text-white/70 transition hover:border-[#DCF87C]/40 hover:text-[#DCF87C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
    >
      <span aria-hidden>{children}</span>
    </button>
  )
}
