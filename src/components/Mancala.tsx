import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { motion, useReducedMotion } from 'framer-motion'

// Mancala (Kalah) — a sowing-and-capture board, and a genuinely new mechanic
// for the Objects & toys family. Everything else there is a single object you
// act on in isolation: the Abacus holds a number you set, the Dice is a throw
// that settles, the Labyrinth and Pinball are one ball under physics. This is
// the first toy here that is a *two-sided game of position* — a turn-based
// contest where the whole state is a row of counts and the only move is to lift
// a handful of seeds and lay them down one per cup, counter-clockwise, reckoning
// several moves ahead.
//
// The rules are the standard Kalah rules, enforced in one pure `computeSow` so
// the board can only ever change by a legal move:
//   • Fourteen cups: indices 0..5 are South's row, 6 is South's store; 7..12 are
//     North's row, 13 is North's store. Sowing runs counter-clockwise.
//   • Lift all the seeds from one of your own cups and drop them one per cup
//     going forward, dropping into your OWN store but skipping your opponent's.
//   • If the last seed lands in your own store, you move again.
//   • If the last seed lands in one of your own cups that was empty, you capture
//     that seed and every seed in the cup directly opposite, into your store.
//   • When either row is emptied, the other player sweeps their remaining seeds
//     into their store and the game ends; most seeds wins.
//
// A seed's drawn position is keyed only to (cup, slot) so the scatter is stable
// as seeds are added — a cup filling looks like it, with nothing jumping.

type Board = number[]

const S_STORE = 6
const N_STORE = 13
const S_PITS = [0, 1, 2, 3, 4, 5]
const N_PITS = [7, 8, 9, 10, 11, 12]
const START_SEEDS = 4

type Side = 'S' | 'N'
const storeOf = (s: Side) => (s === 'S' ? S_STORE : N_STORE)
const oppStoreOf = (s: Side) => (s === 'S' ? N_STORE : S_STORE)
const pitsOf = (s: Side) => (s === 'S' ? S_PITS : N_PITS)
const other = (s: Side): Side => (s === 'S' ? 'N' : 'S')

function freshBoard(): Board {
  const b = new Array(14).fill(0)
  for (const p of [...S_PITS, ...N_PITS]) b[p] = START_SEEDS
  return b
}

/** The full, resolved outcome of sowing from `start` for `side`. Pure — this is
 * both what the animation replays and what the simple opponent scores against. */
interface SowResult {
  after: Board
  path: number[]
  last: number
  extraTurn: boolean
  captured: number
}

function computeSow(board: Board, side: Side, start: number): SowResult {
  const b = board.slice()
  const own = storeOf(side)
  const skip = oppStoreOf(side)
  let seeds = b[start]
  b[start] = 0
  const path: number[] = []
  let idx = start
  while (seeds > 0) {
    idx = (idx + 1) % 14
    if (idx === skip) continue
    b[idx] += 1
    path.push(idx)
    seeds -= 1
  }
  const last = path[path.length - 1]
  const extraTurn = last === own
  let captured = 0
  // Capture: last seed lands in one of your own (non-store) cups that was empty.
  if (pitsOf(side).includes(last) && b[last] === 1) {
    const opposite = 12 - last
    if (b[opposite] > 0) {
      captured = b[opposite] + 1
      b[own] += captured
      b[opposite] = 0
      b[last] = 0
    }
  }
  return { after: b, path, last, extraTurn, captured }
}

const rowEmpty = (b: Board, side: Side) => pitsOf(side).every((p) => b[p] === 0)

/** End-of-game sweep: when one row empties, the other player takes what's left
 * on their own side. Returns a fresh board; leaves a game that isn't over
 * untouched. */
function sweepIfOver(b: Board): { board: Board; over: boolean } {
  const sEmpty = rowEmpty(b, 'S')
  const nEmpty = rowEmpty(b, 'N')
  if (!sEmpty && !nEmpty) return { board: b, over: false }
  const out = b.slice()
  const loser: Side = sEmpty ? 'N' : 'S'
  for (const p of pitsOf(loser)) {
    out[storeOf(loser)] += out[p]
    out[p] = 0
  }
  return { board: out, over: true }
}

/** A deliberately simple, honest greedy opponent for North — it is not claimed
 * to be strong. It looks one move ahead and prefers, in order, a move that earns
 * another turn, then the largest capture, then the move that banks the most into
 * its store, breaking ties toward keeping seeds on its own back cups. */
function chooseNorthMove(board: Board): number | null {
  const legal = N_PITS.filter((p) => board[p] > 0)
  if (legal.length === 0) return null
  let best = legal[0]
  let bestScore = -Infinity
  for (const p of legal) {
    const r = computeSow(board, 'N', p)
    const banked = r.after[N_STORE] - board[N_STORE]
    const score =
      (r.extraTurn ? 100 : 0) + r.captured * 6 + banked + p * 0.25
    if (score > bestScore) {
      bestScore = score
      best = p
    }
  }
  return best
}

// Stable per-slot scatter: seed k of a cup always sits in the same spot, so a
// cup filling up never reshuffles the seeds already in it.
function slotPoint(cup: number, k: number, tall: boolean) {
  const s = ((cup * 73856093) ^ ((k + 1) * 19349663)) >>> 0
  const r1 = frac(Math.sin(s * 0.0001) * 43758.5453)
  const r2 = frac(Math.sin(s * 0.0003 + 1.7) * 24634.6345)
  const radius = Math.sqrt(r1)
  const angle = r2 * Math.PI * 2
  // Normalised to [-1, 1]; stores are tall so they spread vertically.
  return {
    x: Math.cos(angle) * radius * (tall ? 0.72 : 0.92),
    y: Math.sin(angle) * radius * (tall ? 1.6 : 0.92),
  }
}
const frac = (n: number) => n - Math.floor(n)

// Three calm seed tints — mostly ivory, a few lime, the odd slate — picked
// deterministically per slot so the mix is stable.
const SEED_TINTS = [
  'radial-gradient(60% 60% at 35% 30%, #fdfdf6, #d9d6c4 70%, #b4b09a)',
  'radial-gradient(60% 60% at 35% 30%, #fdfdf6, #d9d6c4 70%, #b4b09a)',
  'radial-gradient(60% 60% at 35% 30%, #fdfdf6, #d9d6c4 70%, #b4b09a)',
  'radial-gradient(60% 60% at 35% 30%, #eaf9b8, #c9ec7e 65%, #9fc24c)',
  'radial-gradient(60% 60% at 35% 30%, #cfd6df, #9aa4b2 70%, #6f7a89)',
]
const tintFor = (cup: number, k: number) =>
  SEED_TINTS[(((cup * 31 + k * 7) % SEED_TINTS.length) + SEED_TINTS.length) % SEED_TINTS.length]

/**
 * A playable Mancala (Kalah) board. South is you (the bottom row); North plays
 * a simple greedy opponent by default, or hand it off to a second player with
 * the toggle. Click one of your cups to sow it; the seeds drop one per cup,
 * counter-clockwise, and the rules — extra turns, captures, the end-game sweep —
 * are enforced in one pure function so nothing can cheat.
 *
 * Under `prefers-reduced-motion` the seeds don't travel: a move resolves in one
 * step, fully announced, and the board stays entirely playable and legible.
 */
export function Mancala({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion()
  const [board, setBoard] = useState<Board>(freshBoard)
  const [turn, setTurn] = useState<Side>('S')
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [active, setActive] = useState<number | null>(null)
  const [flash, setFlash] = useState<number | null>(null)
  const [vsComputer, setVsComputer] = useState(true)
  const [status, setStatus] = useState('South to move. Pick one of your cups to sow.')

  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }, [])
  useEffect(() => () => clearTimers(), [clearTimers])

  // `conclude` schedules the opponent's reply through this ref, which is wired
  // to `runMove` below — avoids a declaration cycle between the two callbacks.
  const runMoveRef = useRef<(side: Side, start: number | null, from?: Board) => void>(() => {})

  const southScore = board[S_STORE]
  const northScore = board[N_STORE]

  const sideName = (s: Side) => (s === 'S' ? 'South' : 'North')

  const conclude = useCallback(
    (res: SowResult, side: Side) => {
      const { board: swept, over: isOver } = sweepIfOver(res.after)
      setBoard(swept)
      setActive(null)
      if (res.captured > 0) {
        setFlash(res.last)
        const t = setTimeout(() => setFlash(null), 700)
        timers.current.push(t)
      }

      if (isOver) {
        setOver(true)
        setBusy(false)
        const s = swept[S_STORE]
        const n = swept[N_STORE]
        setStatus(
          s === n
            ? `Game over — a tie at ${s} seeds each.`
            : `Game over — ${s > n ? 'South' : 'North'} wins, ${Math.max(s, n)} to ${Math.min(s, n)}.`,
        )
        return
      }

      const next = res.extraTurn ? side : other(side)
      setTurn(next)
      const capNote = res.captured > 0 ? ` Captured ${res.captured}.` : ''
      if (res.extraTurn) {
        setStatus(`${sideName(side)} lands in the store — another move.${capNote}`)
      } else {
        setStatus(`${capNote} ${sideName(next)} to move.`.trim())
      }

      if (next === 'N' && vsComputer) {
        // Hand the turn to the greedy opponent after a short beat.
        const t = setTimeout(
          () => runMoveRef.current('N', chooseNorthMove(swept), swept),
          reduce ? 260 : 620,
        )
        timers.current.push(t)
      } else {
        setBusy(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce, vsComputer],
  )

  // Play a move for `side` from cup `start`, optionally against an explicit
  // board (used when the opponent plays off the just-settled position).
  const runMove = useCallback(
    (side: Side, start: number | null, from?: Board) => {
      const base = from ?? board
      if (start === null || base[start] === 0 || !pitsOf(side).includes(start)) {
        setBusy(false)
        return
      }
      setBusy(true)
      const res = computeSow(base, side, start)

      if (reduce) {
        // No travel: show the scooped cup, then the settled board a beat later.
        const scooped = base.slice()
        scooped[start] = 0
        setBoard(scooped)
        setActive(start)
        const t = setTimeout(() => conclude(res, side), 160)
        timers.current.push(t)
        return
      }

      // Animate: empty the cup, then drop one seed per cup along the path.
      const work = base.slice()
      work[start] = 0
      setBoard(work.slice())
      setActive(start)
      let i = 0
      const drop = () => {
        if (i >= res.path.length) {
          conclude(res, side)
          return
        }
        work[res.path[i]] += 1
        setBoard(work.slice())
        setActive(res.path[i])
        i += 1
        const t = setTimeout(drop, 150)
        timers.current.push(t)
      }
      const t0 = setTimeout(drop, 180)
      timers.current.push(t0)
    },
    [board, reduce, conclude],
  )
  runMoveRef.current = runMove

  const onPit = useCallback(
    (side: Side, idx: number) => {
      if (busy || over) return
      if (side !== turn) return
      if (side === 'N' && vsComputer) return
      if (board[idx] === 0) return
      runMove(side, idx)
    },
    [busy, over, turn, vsComputer, board, runMove],
  )

  const reset = useCallback(() => {
    clearTimers()
    setBoard(freshBoard())
    setTurn('S')
    setBusy(false)
    setOver(false)
    setActive(null)
    setFlash(null)
    setStatus('New game. South to move — pick one of your cups to sow.')
  }, [clearTimers])

  const toggleOpponent = useCallback(() => {
    clearTimers()
    setBusy(false)
    setActive(null)
    setVsComputer((v) => !v)
  }, [clearTimers])

  const myTurn = turn === 'S' || !vsComputer
  const canPlay = (side: Side, idx: number) =>
    !busy && !over && side === turn && board[idx] > 0 && !(side === 'N' && vsComputer)

  return (
    <div className={className}>
      {/* Score + turn header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 px-1">
        <div className="flex items-center gap-6">
          <ScoreChip label={vsComputer ? 'You · South' : 'South'} score={southScore} lit={turn === 'S'} />
          <ScoreChip
            label={vsComputer ? 'Opponent · North' : 'North'}
            score={northScore}
            lit={turn === 'N'}
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleOpponent}
            aria-pressed={vsComputer}
            className="rounded-full border border-white/15 bg-white/[0.03] px-4 py-2 text-sm font-medium text-white/70 transition-colors hover:border-white/30 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DCF87C]"
          >
            {vsComputer ? 'Vs. computer' : 'Two players'}
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded-full border border-white/15 bg-white/[0.03] px-4 py-2 text-sm font-medium text-white/70 transition-colors hover:border-white/30 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DCF87C]"
          >
            New game
          </button>
        </div>
      </div>

      {/* The board */}
      <div
        className="mx-auto w-full max-w-3xl overflow-x-auto rounded-[28px] border border-white/10 bg-gradient-to-b from-[#241d14] to-[#120d08] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-6"
        role="group"
        aria-label="Mancala board"
      >
        <div className="flex min-w-[520px] items-stretch gap-3 sm:gap-4">
          {/* North's store (left) */}
          <Store
            label={`North store, ${northScore} seeds`}
            index={N_STORE}
            seeds={northScore}
            flash={flash === N_STORE}
          />

          {/* The two rows of cups */}
          <div className="flex flex-1 flex-col justify-between gap-3 sm:gap-4">
            {/* North row: displayed left-to-right as 12..7 (sowing runs the
                other way, but the viewer reads North's row mirrored). */}
            <div className="grid grid-cols-6 gap-3 sm:gap-4">
              {[12, 11, 10, 9, 8, 7].map((idx) => (
                <Pit
                  key={idx}
                  index={idx}
                  side="N"
                  seeds={board[idx]}
                  active={active === idx}
                  flash={flash === idx}
                  playable={canPlay('N', idx)}
                  interactive={!vsComputer}
                  onClick={() => onPit('N', idx)}
                  reduce={!!reduce}
                />
              ))}
            </div>

            {/* Centre seam */}
            <div className="pointer-events-none mx-1 h-px bg-white/10" aria-hidden />

            {/* South row: 0..5 left-to-right, the viewer's own cups. */}
            <div className="grid grid-cols-6 gap-3 sm:gap-4">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <Pit
                  key={idx}
                  index={idx}
                  side="S"
                  seeds={board[idx]}
                  active={active === idx}
                  flash={flash === idx}
                  playable={canPlay('S', idx)}
                  interactive
                  onClick={() => onPit('S', idx)}
                  reduce={!!reduce}
                />
              ))}
            </div>
          </div>

          {/* South's store (right) */}
          <Store
            label={`South store, ${southScore} seeds`}
            index={S_STORE}
            seeds={southScore}
            flash={flash === S_STORE}
            mine
          />
        </div>
      </div>

      {/* Live status */}
      <p className="mt-4 px-1 text-center text-sm text-white/55" aria-live="polite">
        {status}
      </p>
      <p className="mt-1 px-1 text-center text-xs text-white/35">
        Lift a cup and lay one seed in each going counter-clockwise, into your own store but not your
        opponent&rsquo;s. Land in your store to move again; land in an empty cup of yours to capture
        the seeds across from it.
      </p>

      {myTurn && !over && (
        <span className="sr-only">
          {sideName(turn)} to move. Your cups are the {turn === 'S' ? 'bottom' : 'top'} row.
        </span>
      )}
    </div>
  )
}

function ScoreChip({ label, score, lit }: { label: string; score: number; lit: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className={`h-2 w-2 rounded-full transition-colors ${lit ? 'bg-[#DCF87C]' : 'bg-white/20'}`}
      />
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/45">
          {label}
        </div>
        <div className="font-display text-2xl font-semibold tabular-nums text-white sm:text-3xl">
          {score}
        </div>
      </div>
    </div>
  )
}

function Store({
  label,
  index,
  seeds,
  flash,
  mine = false,
}: {
  label: string
  index: number
  seeds: number
  flash: boolean
  mine?: boolean
}) {
  return (
    <div
      className="relative flex w-16 shrink-0 flex-col items-center justify-center rounded-[22px] border transition-colors sm:w-20"
      style={{
        borderColor: flash ? 'rgba(220,248,124,0.6)' : mine ? 'rgba(220,248,124,0.2)' : 'rgba(255,255,255,0.1)',
        background:
          'radial-gradient(120% 70% at 50% 20%, rgba(0,0,0,0.5), rgba(0,0,0,0.65)), linear-gradient(to bottom, rgba(255,255,255,0.03), rgba(0,0,0,0.3))',
        boxShadow: flash
          ? '0 0 24px rgba(220,248,124,0.35), inset 0 2px 10px rgba(0,0,0,0.6)'
          : 'inset 0 2px 10px rgba(0,0,0,0.6)',
      }}
      role="img"
      aria-label={label}
    >
      <SeedScatter cup={index} count={seeds} tall />
      <span className="font-display absolute bottom-2 text-sm font-semibold tabular-nums text-white/80">
        {seeds}
      </span>
    </div>
  )
}

function Pit({
  index,
  side,
  seeds,
  active,
  flash,
  playable,
  interactive,
  onClick,
  reduce,
}: {
  index: number
  side: Side
  seeds: number
  active: boolean
  flash: boolean
  playable: boolean
  interactive: boolean
  onClick: () => void
  reduce: boolean
}) {
  const sideName = side === 'S' ? 'South' : 'North'
  const label = `${sideName} cup, ${seeds} ${seeds === 1 ? 'seed' : 'seeds'}${
    playable ? ' — sow' : ''
  }`
  const Tag: 'button' | 'div' = interactive ? 'button' : 'div'
  return (
    <motion.div
      initial={false}
      animate={reduce ? {} : { scale: active ? 1.05 : 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 26 }}
    >
      <Tag
        {...(interactive
          ? { type: 'button' as const, onClick, disabled: !playable, 'aria-label': label }
          : { role: 'img', 'aria-label': label })}
        className={`relative flex aspect-square w-full items-center justify-center rounded-full border outline-none transition-colors ${
          interactive ? 'focus-visible:ring-2 focus-visible:ring-[#DCF87C]' : ''
        } ${playable ? 'cursor-pointer' : interactive ? 'cursor-default' : ''}`}
        style={{
          borderColor: flash
            ? 'rgba(220,248,124,0.7)'
            : active
              ? 'rgba(220,248,124,0.5)'
              : playable
                ? 'rgba(220,248,124,0.28)'
                : 'rgba(255,255,255,0.1)',
          background:
            'radial-gradient(90% 90% at 50% 28%, rgba(0,0,0,0.5), rgba(0,0,0,0.62) 70%, rgba(0,0,0,0.5)), linear-gradient(to bottom, rgba(255,255,255,0.03), rgba(0,0,0,0.28))',
          boxShadow: flash
            ? '0 0 20px rgba(220,248,124,0.4), inset 0 2px 8px rgba(0,0,0,0.6)'
            : playable
              ? '0 0 10px rgba(220,248,124,0.12), inset 0 2px 8px rgba(0,0,0,0.6)'
              : 'inset 0 2px 8px rgba(0,0,0,0.6)',
        }}
      >
        <SeedScatter cup={index} count={seeds} />
        {seeds > 0 && (
          <span className="pointer-events-none absolute bottom-1 right-1.5 text-[10px] font-semibold tabular-nums text-white/45">
            {seeds}
          </span>
        )}
      </Tag>
    </motion.div>
  )
}

const MAX_DRAWN = 14

function SeedScatter({ cup, count, tall = false }: { cup: number; count: number; tall?: boolean }) {
  const points = useMemo(() => {
    const n = Math.min(count, MAX_DRAWN)
    return Array.from({ length: n }, (_, k) => ({ k, ...slotPoint(cup, k, tall) }))
  }, [cup, count, tall])

  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      {points.map(({ k, x, y }) => (
        <span
          key={k}
          className="absolute left-1/2 top-1/2 rounded-full"
          style={{
            width: tall ? 11 : 12,
            height: tall ? 11 : 12,
            transform: `translate(calc(-50% + ${x * (tall ? 20 : 26)}px), calc(-50% + ${y * (tall ? 34 : 26)}px))`,
            background: tintFor(cup, k),
            boxShadow: '0 1px 2px rgba(0,0,0,0.55), inset 0 1px 1px rgba(255,255,255,0.5)',
          }}
        />
      ))}
    </span>
  )
}
