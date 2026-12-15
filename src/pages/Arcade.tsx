import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Eyebrow } from '../components/Eyebrow'
import { Reveal } from '../components/Reveal'
import { GradientText } from '../components/GradientText'
import { Seo } from '../components/Seo'
import { Simon } from '../components/Simon'
import { LightsOut } from '../components/LightsOut'
import { Mastermind } from '../components/Mastermind'
import { Minesweeper } from '../components/Minesweeper'
import { Nonogram } from '../components/Nonogram'
import { TicTacToe } from '../components/TicTacToe'
import { SlidePuzzle } from '../components/SlidePuzzle'
import { Game2048 } from '../components/Game2048'
import { PegSolitaire } from '../components/PegSolitaire'
import { Sokoban } from '../components/Sokoban'

const EASE = [0.16, 1, 0.3, 1] as const

// The arcade gathers the hand-built games that otherwise sit deep in the
// Playground into one place to actually play. Every cabinet is a real component
// written from scratch — no game engine, no library — so this page is evidence
// of the craft as much as it is a diversion. Each one is a different *kind* of
// thinking; the one-liners name the mechanic so the set reads as a deliberate
// spread, not a pile of toys. Honest throughout: nothing here is invented, and
// every game respects reduced motion in its own component.
interface Cabinet {
  id: string
  name: string
  /** The kind of thinking the game is — the throughline across the set. */
  kind: string
  /** One honest line on what you actually do. */
  line: string
  /** The live game, already spaced for the stage. */
  render: () => ReactNode
}

const CABINETS: Cabinet[] = [
  {
    id: 'simon',
    name: 'Simon',
    kind: 'Recall',
    line: 'Watch the sequence light up, then play it back. It grows by one each round.',
    render: () => <Simon />,
  },
  {
    id: 'lights-out',
    name: 'Lights Out',
    kind: 'Parity',
    line: 'Press a tile and its neighbours flip. Turn the whole board dark.',
    render: () => <LightsOut />,
  },
  {
    id: 'mastermind',
    name: 'Mastermind',
    kind: 'Deduction',
    line: 'Guess the hidden colours; the pegs tell you how close. Narrow it down.',
    render: () => <Mastermind />,
  },
  {
    id: 'minesweeper',
    name: 'Minesweeper',
    kind: 'Uncertainty',
    line: 'Read the numbers, flag the mines, clear the field without guessing blind.',
    render: () => <Minesweeper />,
  },
  {
    id: 'nonogram',
    name: 'Nonogram',
    kind: 'Logic',
    line: 'Deduce a small picture from the run-length clues down each row and column.',
    render: () => <Nonogram />,
  },
  {
    id: 'tic-tac-toe',
    name: 'Tic-Tac-Toe',
    kind: 'Perfect play',
    line: 'The classic, against an opponent that never makes a mistake. Aim for the draw.',
    render: () => <TicTacToe size={104} />,
  },
  {
    id: 'slide-puzzle',
    name: 'Slide puzzle',
    kind: 'Order',
    line: 'Slide the tiles back into sequence, one empty square at a time.',
    render: () => <SlidePuzzle />,
  },
  {
    id: '2048',
    name: '2048',
    kind: 'Merging',
    line: 'Swipe to slide every tile; equal numbers fuse and double. Keep the board alive.',
    render: () => <Game2048 />,
  },
  {
    id: 'peg-solitaire',
    name: 'Peg solitaire',
    kind: 'Reduction',
    line: 'Jump a peg over its neighbour to remove it. Finish with a single peg left.',
    render: () => <PegSolitaire />,
  },
  {
    id: 'sokoban',
    name: 'Sokoban',
    kind: 'Foresight',
    line: 'Push every crate onto a target. You can only push, never pull, so plan the dead ends.',
    render: () => <Sokoban />,
  },
]

export default function Arcade() {
  const reduce = useReducedMotion()
  const [activeId, setActiveId] = useState(CABINETS[0].id)
  const activeIndex = useMemo(
    () => Math.max(0, CABINETS.findIndex((c) => c.id === activeId)),
    [activeId],
  )
  const active = CABINETS[activeIndex]
  const railRef = useRef<HTMLDivElement>(null)

  const select = useCallback((index: number) => {
    const wrapped = (index + CABINETS.length) % CABINETS.length
    setActiveId(CABINETS[wrapped].id)
  }, [])

  // Left/right arrows cycle cabinets when focus is on the rail, so the arcade is
  // playable from the keyboard, not just the pointer. Kept scoped to the rail so
  // it never hijacks arrow keys a game itself uses.
  const onRailKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault()
        select(activeIndex + 1)
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        select(activeIndex - 1)
      }
    },
    [activeIndex, select],
  )

  // Keep the selected cabinet scrolled into view in the horizontal rail (mobile)
  // so cycling by keyboard never hides the active chip off-screen.
  useEffect(() => {
    const rail = railRef.current
    if (!rail) return
    const el = rail.querySelector<HTMLElement>(`[data-cab="${activeId}"]`)
    el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', inline: 'nearest', block: 'nearest' })
  }, [activeId, reduce])

  return (
    <>
      <Seo
        title="The arcade"
        description="A small arcade of games Arseniy Cherednichenko built by hand — Simon, Lights Out, Mastermind, Minesweeper, a nonogram, a slide puzzle, 2048, Sokoban and more. No game engine, every one coded from scratch."
      />

      {/* INTRO */}
      <header className="mx-auto w-full max-w-4xl px-6 pb-10 pt-36 sm:pt-44">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <Eyebrow>Play</Eyebrow>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.05, ease: EASE }}
          className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl"
        >
          The <GradientText>arcade.</GradientText>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
          className="mt-8 max-w-xl text-lg leading-relaxed text-white/60"
        >
          Ten small games, each a different kind of thinking &mdash; recall, deduction, parity,
          order, foresight. Every one is a component written from scratch, no game engine
          underneath. Pick a cabinet and play.
        </motion.p>
      </header>

      {/* CABINET RAIL */}
      <section className="mx-auto w-full max-w-5xl px-6">
        <Reveal>
          <div
            ref={railRef}
            role="tablist"
            aria-label="Pick a game"
            onKeyDown={onRailKey}
            className="flex gap-3 overflow-x-auto pb-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible"
          >
            {CABINETS.map((c, i) => {
              const selected = c.id === activeId
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  data-cab={c.id}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(i)}
                  className={`group relative shrink-0 rounded-2xl border px-4 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 ${
                    selected
                      ? 'border-[#DCF87C]/50 bg-[#DCF87C]/[0.07]'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className={`block font-display text-base font-semibold tracking-tight ${
                      selected ? 'text-[#DCF87C]' : 'text-white/85'
                    }`}
                  >
                    {c.name}
                  </span>
                  <span className="mt-0.5 block text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/35">
                    {c.kind}
                  </span>
                </button>
              )
            })}
          </div>
        </Reveal>
      </section>

      {/* STAGE */}
      <section className="mx-auto w-full max-w-5xl px-6 pb-16 pt-6">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.4fr] lg:items-stretch">
          {/* The active game's caption — kept beside the stage so you always know
              what you are looking at and what it is asking of you. */}
          <Reveal>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${active.id}-caption`}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="flex h-full flex-col rounded-[2rem] border border-white/10 bg-white/[0.02] p-7 sm:p-8"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#DCF87C]">
                  {active.kind}
                </span>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                  {active.name}
                </h2>
                <p className="mt-4 max-w-sm text-base leading-relaxed text-white/60">{active.line}</p>
                <div className="mt-auto pt-8">
                  <p className="text-sm leading-relaxed text-white/40">
                    Game {activeIndex + 1} of {CABINETS.length}. Written by hand, no engine.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => select(activeIndex - 1)}
                      className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold text-white/80 transition-colors hover:border-white/30 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
                    >
                      <span aria-hidden>&larr;</span> Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => select(activeIndex + 1)}
                      className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold text-white/80 transition-colors hover:border-white/30 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
                    >
                      Next <span aria-hidden>&rarr;</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </Reveal>

          {/* The cabinet itself — a framed, inset stage that the live game mounts
              into. Only the active game is mounted, so the heavier pieces never
              run in the background. */}
          <Reveal delay={0.06}>
            <div className="relative flex min-h-[26rem] items-center justify-center overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/[0.035] to-white/[0.01] p-6 sm:min-h-[32rem] sm:p-10">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-70 [background:radial-gradient(ellipse_at_top,rgba(220,248,124,0.08),transparent_60%)]"
              />
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={reduce ? false : { opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? undefined : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.32, ease: EASE }}
                  className="relative flex w-full items-center justify-center"
                >
                  {active.render()}
                </motion.div>
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </section>

      {/* OUTRO */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-24">
        <Reveal>
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.02] p-8 sm:p-10">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              All built the same way as everything else here.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/55">
              No arcade engine, no copied code &mdash; each of these is a small, self-contained React
              component with its own state and rules. They live in the wider component library too, among
              the motion work and the interface parts.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/playground"
                className="rounded-full bg-[#DCF87C] px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-[#e6ff8f]"
              >
                The full playground
              </Link>
              <Link
                to="/library"
                className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/[0.06]"
              >
                The library
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
