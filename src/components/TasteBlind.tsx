import { useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

// TasteBlind — "Can you feel it?"
//
// A genuinely different instrument from the rest of the page. The ten demos
// above announce which version is considered; the DetailStack lets you compose
// the care deliberately. This one takes it away: two unlabelled versions of the
// same small interface, side by side, and you have to *commit* a gut call —
// which one feels more considered — before anything is revealed. Only then does
// it name the considered one, show the one real design note behind the delta,
// and keep a running tally of how often your instinct matched the judgement
// that actually shipped.
//
// It reads the person by contrast: not a spectrum you drag, not a stance you
// read, but the measured distance between a visitor's eye and Arseniy's. It
// invents nothing — every pair is a live component already on this page, and
// every note is the same care described in the demo grid. The sides are
// shuffled per round (and re-shuffled on retry) so position tells you nothing.

const EASE = [0.16, 1, 0.3, 1] as const

export type BlindRound = {
  id: string
  /** Revealed only after the commit. */
  title: string
  /** The one honest sentence on what the care actually was. */
  note: string
  plain: ReactNode
  considered: ReactNode
}

type Side = 'A' | 'B'

export function TasteBlind({ rounds }: { rounds: BlindRound[] }) {
  const reduce = useReducedMotion()
  const n = rounds.length

  // Re-shuffling nonce: bumped on "Try again" so a fresh layout is computed and
  // a repeat visitor cannot memorise the sides.
  const [nonce, setNonce] = useState(0)
  // layout[i] === true  ->  the considered version sits on the LEFT (A).
  const layout = useMemo(
    () => rounds.map(() => Math.random() < 0.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rounds, nonce],
  )

  const [idx, setIdx] = useState(0)
  const [pick, setPick] = useState<Side | null>(null)
  // One boolean per completed round: did the gut call match the shipped care?
  const [results, setResults] = useState<boolean[]>([])
  const nextRef = useRef<HTMLButtonElement | null>(null)

  const done = idx >= n
  const round = done ? null : rounds[idx]
  const consideredSide: Side = !done && layout[idx] ? 'A' : 'B'
  const committed = pick !== null
  const matched = results.filter(Boolean).length

  function contentFor(side: Side): ReactNode {
    if (!round) return null
    const consideredHere = side === consideredSide
    return consideredHere ? round.considered : round.plain
  }

  function commit(side: Side) {
    if (committed || !round) return
    const right = side === consideredSide
    setPick(side)
    setResults((r) => [...r, right])
    // Move focus to the advance control so keyboard users carry straight on.
    window.setTimeout(() => nextRef.current?.focus(), reduce ? 0 : 60)
  }

  function advance() {
    setPick(null)
    setIdx((i) => i + 1)
  }

  function restart() {
    setResults([])
    setPick(null)
    setIdx(0)
    setNonce((k) => k + 1)
  }

  // --- Summary ---------------------------------------------------------------
  if (done) {
    const verdict =
      matched === n
        ? 'Dead on — you saw every one of them.'
        : matched === 0
          ? 'Not one — which is the whole point: none of this shouts.'
          : matched >= n - 1
            ? 'Close to the bone. You feel most of it.'
            : matched >= Math.ceil(n / 2)
              ? 'More than half. The eye is already there.'
              : 'Fewer than half — and that is the honest truth about taste: it hides.'
    return (
      <motion.div
        key="summary"
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="rounded-3xl border border-white/10 bg-white/[0.015] p-8 text-center sm:p-10"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/40">
          Your eye against mine
        </p>
        <p className="mt-4 font-display text-5xl font-bold leading-none tracking-tight text-white sm:text-6xl">
          <span className="tabular-nums text-[#DCF87C]">{matched}</span>
          <span className="text-white/30"> / {n}</span>
        </p>
        <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-white/60">{verdict}</p>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/40">
          Matching me was never the point. The point is that the difference is real enough to feel at
          all — before anyone tells you where to look.
        </p>
        <button
          type="button"
          onClick={restart}
          className="mt-7 rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-white/75 outline-none transition hover:border-white/30 hover:text-white focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]"
        >
          Run it again
        </button>
      </motion.div>
    )
  }

  // --- A round ---------------------------------------------------------------
  const verdictLine = committed
    ? pick === consideredSide
      ? 'You felt it.'
      : 'The care was in the other one.'
    : null

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.015] p-6 sm:p-7">
      {/* Progress + tally */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">
          Round {idx + 1} <span className="text-white/25">of {n}</span>
        </p>
        <div className="flex items-center gap-1.5" aria-label={`Matched ${matched} so far`}>
          {rounds.map((r, i) => {
            const state = i < results.length ? (results[i] ? 'hit' : 'miss') : i === idx ? 'now' : 'todo'
            return (
              <span
                key={r.id}
                aria-hidden
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  state === 'hit'
                    ? 'w-5 bg-[#DCF87C]'
                    : state === 'miss'
                      ? 'w-5 bg-white/25'
                      : state === 'now'
                        ? 'w-5 bg-white/50'
                        : 'w-1.5 bg-white/15'
                }`}
              />
            )
          })}
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-white/55">
        Two versions of the same thing. One had the care taken; one did not.{' '}
        <span className="text-white/80">Which feels more considered?</span>
      </p>

      {/* The two unlabelled options */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {(['A', 'B'] as Side[]).map((side) => {
          const isConsidered = side === consideredSide
          const isPick = pick === side
          const reveal = committed
          return (
            <div
              key={`${idx}-${side}-${nonce}`}
              className={`relative flex flex-col overflow-hidden rounded-2xl border bg-black/20 transition-colors duration-300 ${
                reveal && isConsidered
                  ? 'border-[#DCF87C]/40'
                  : isPick
                    ? 'border-white/30'
                    : 'border-white/10'
              }`}
            >
              {/* The live specimen — inert until the call is committed, so the
                  click can only ever be the gut call, never the demo itself. */}
              <div
                className={`flex min-h-[148px] flex-1 items-center justify-center p-6 ${
                  committed ? '' : 'pointer-events-none select-none'
                }`}
              >
                {contentFor(side)}
              </div>

              {/* Reveal tag */}
              <AnimatePresence>
                {reveal && (
                  <motion.span
                    initial={reduce ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                      isConsidered ? 'bg-[#DCF87C] text-black' : 'bg-white/10 text-white/55'
                    }`}
                  >
                    {isConsidered ? 'Considered' : 'Plain'}
                  </motion.span>
                )}
              </AnimatePresence>

              {/* Your call marker */}
              <AnimatePresence>
                {reveal && isPick && (
                  <motion.span
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    className="absolute right-3 top-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40"
                  >
                    Your call
                  </motion.span>
                )}
              </AnimatePresence>

              {/* Pick button — only before the commit */}
              {!committed && (
                <button
                  type="button"
                  onClick={() => commit(side)}
                  aria-label={`This one feels more considered (option ${side})`}
                  className="border-t border-white/10 px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white/50 outline-none transition hover:bg-white/[0.04] hover:text-white/80 focus-visible:bg-white/[0.04] focus-visible:text-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DCF87C]/50"
                >
                  This one
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Verdict + the honest note, announced politely */}
      <div aria-live="polite" className="min-h-[1px]">
        <AnimatePresence mode="wait">
          {committed && round && (
            <motion.div
              key={`reveal-${idx}`}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="mt-5 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="max-w-xl">
                <p className="font-display text-base font-semibold tracking-tight text-white/90">
                  {verdictLine}{' '}
                  <span className="font-normal text-white/50">
                    {round.title} — the considered one.
                  </span>
                </p>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{round.note}</p>
              </div>
              <button
                ref={nextRef}
                type="button"
                onClick={advance}
                className="shrink-0 self-start rounded-full bg-[#DCF87C] px-5 py-2.5 text-sm font-semibold text-black outline-none transition hover:brightness-105 focus-visible:ring-2 focus-visible:ring-[#DCF87C]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]"
              >
                {idx + 1 === n ? 'See your result' : 'Next'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
