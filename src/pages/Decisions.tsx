import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SplitText } from '../components/SplitText'
import { MagneticButton } from '../components/MagneticButton'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { Seo } from '../components/Seo'
import { DECISIONS, DECISION_COUNT, type Decision } from '../data/decisions'

const EASE = [0.16, 1, 0.3, 1] as const

// The distinct areas, in first-appearance order, each with its real count —
// derived from the data so a new decision in a new area shows up here for free.
const AREAS: readonly { name: string; count: number }[] = (() => {
  const order: string[] = []
  const counts = new Map<string, number>()
  for (const d of DECISIONS) {
    if (!counts.has(d.area)) order.push(d.area)
    counts.set(d.area, (counts.get(d.area) ?? 0) + 1)
  }
  return order.map((name) => ({ name, count: counts.get(name) ?? 0 }))
})()

// A horizontal, keyboard-navigable row of area chips above the index. Not a
// tablist (the index below already owns those roles) — a group of toggles, so
// the single active filter reads as aria-pressed. One lit accent at a time.
function AreaFilter({
  active,
  onPick,
  total,
}: {
  active: string | null
  onPick: (area: string | null) => void
  total: number
}) {
  const chip = (isOn: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 ${
      isOn
        ? 'border-[#DCF87C]/40 bg-[#DCF87C]/[0.08] text-[#DCF87C]'
        : 'border-white/10 bg-white/[0.02] text-white/55 hover:border-white/20 hover:text-white/80'
    }`
  return (
    <div role="group" aria-label="Filter decisions by area" className="flex flex-wrap gap-2">
      <button type="button" onClick={() => onPick(null)} aria-pressed={active === null} className={chip(active === null)}>
        All
        <span className={`tabular-nums ${active === null ? 'text-[#DCF87C]/70' : 'text-white/30'}`}>{total}</span>
      </button>
      {AREAS.map((a) => {
        const isOn = active === a.name
        return (
          <button
            key={a.name}
            type="button"
            onClick={() => onPick(isOn ? null : a.name)}
            aria-pressed={isOn}
            className={chip(isOn)}
          >
            {a.name}
            <span className={`tabular-nums ${isOn ? 'text-[#DCF87C]/70' : 'text-white/30'}`}>{a.count}</span>
          </button>
        )
      })}
    </div>
  )
}

// The index of decisions — a real tablist. A roving focus moves with the arrow
// keys, Home/End jump to the ends, and the panel to the right is the matching
// tabpanel. Vertical on every width; it is a list of calls, read top to bottom.
// It renders whatever filtered slice it is handed (`items`) but always reports
// the selection back as the call's absolute index, so the area filter can hide
// rows without the panel, hash, or keyboard nav losing track of the real list.
function DecisionIndex({
  items,
  activeId,
  onSelect,
  tabIdFor,
  panelId,
}: {
  items: readonly Decision[]
  activeId: string
  onSelect: (globalIndex: number) => void
  tabIdFor: (id: string) => string
  panelId: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const pos = items.findIndex((d) => d.id === activeId)

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (items.length === 0) return
      const last = items.length - 1
      const here = pos < 0 ? 0 : pos
      let nextPos = here
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextPos = here >= last ? 0 : here + 1
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextPos = here <= 0 ? last : here - 1
      else if (e.key === 'Home') nextPos = 0
      else if (e.key === 'End') nextPos = last
      else return
      e.preventDefault()
      onSelect(DECISIONS.findIndex((d) => d.id === items[nextPos].id))
      refs.current[nextPos]?.focus()
    },
    [items, pos, onSelect],
  )

  return (
    <div
      role="tablist"
      aria-label="The decisions behind the site"
      aria-orientation="vertical"
      onKeyDown={onKeyDown}
      className="flex flex-col gap-1.5"
    >
      {items.map((d, i) => {
        const isActive = d.id === activeId
        return (
          <button
            key={d.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="tab"
            id={tabIdFor(d.id)}
            aria-selected={isActive}
            aria-controls={isActive ? panelId : undefined}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onSelect(DECISIONS.findIndex((x) => x.id === d.id))}
            className={`group relative flex items-start gap-3 rounded-xl border px-4 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 ${
              isActive
                ? 'border-[#DCF87C]/30 bg-[#DCF87C]/[0.06]'
                : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
            }`}
          >
            {/* active spine */}
            <span
              aria-hidden
              className="absolute left-0 top-1/2 h-6 w-[2px] -translate-y-1/2 rounded-full transition-colors"
              style={{ backgroundColor: isActive ? '#DCF87C' : 'transparent' }}
            />
            <span
              className="mt-[0.1rem] font-display text-[0.7rem] font-semibold tabular-nums transition-colors"
              style={{ color: isActive ? '#DCF87C' : 'rgba(255,255,255,0.3)' }}
            >
              {d.index}
            </span>
            <span className="min-w-0">
              <span
                className={`block font-display text-[0.95rem] font-semibold leading-snug tracking-tight transition-colors ${
                  isActive ? 'text-white' : 'text-white/60 group-hover:text-white/85'
                }`}
              >
                {d.chose}
              </span>
              <span className="mt-0.5 block text-[0.72rem] uppercase tracking-[0.14em] text-white/35">
                {d.area}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

// The comparison — the heart of the page. The call taken, lit, set against the
// real alternative, struck through and dimmed. "This, not that," shown rather
// than asserted.
function Fork({ decision, reduce }: { decision: Decision; reduce: boolean | null }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch">
      {/* chosen */}
      <div className="rounded-2xl border border-[#DCF87C]/30 bg-[#DCF87C]/[0.05] p-5">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#DCF87C]">Chosen</p>
        <p className="mt-2 font-display text-lg font-semibold leading-snug tracking-tight text-white">
          {decision.chose}
        </p>
      </div>

      {/* divider glyph */}
      <div className="hidden items-center justify-center sm:flex">
        <span
          aria-hidden
          className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-white/30"
        >
          not
        </span>
      </div>

      {/* passed over */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-white/35">
          Passed over
        </p>
        <p
          className="mt-2 font-display text-lg font-medium leading-snug tracking-tight text-white/40 line-through decoration-white/25"
          style={reduce ? undefined : { textDecorationThickness: '1px' }}
        >
          {decision.over}
        </p>
      </div>
    </div>
  )
}

export default function Decisions() {
  const reduce = useReducedMotion()
  const [active, setActive] = useState(0)
  const [areaFilter, setAreaFilter] = useState<string | null>(null)
  const decision = DECISIONS[active]
  const panelId = 'decision-panel'
  const tabIdFor = (id: string) => `decision-tab-${id}`

  // The filtered slice shown in the index + stepped through below. When no area
  // is picked it is the whole list, so everything else stays unchanged.
  const visible = useMemo(
    () => (areaFilter ? DECISIONS.filter((d) => d.area === areaFilter) : DECISIONS),
    [areaFilter],
  )
  const pos = visible.findIndex((d) => d.id === decision.id)

  // Open on a deep-link hash (e.g. /decisions#two-faces).
  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    if (!hash) return
    const idx = DECISIONS.findIndex((d) => d.id === hash)
    if (idx >= 0) setActive(idx)
  }, [])

  // Keep the hash in step with the selection without a router nav — a nav would
  // jump the scroll; replaceState keeps the deep-link honest and the page still.
  const select = useCallback((i: number) => {
    setActive(i)
    const id = DECISIONS[i]?.id
    if (id) window.history.replaceState(null, '', `#${id}`)
  }, [])

  // Picking an area narrows the index; if the open call is not in the new slice,
  // jump the selection to the first call that is, so the panel never shows a
  // decision the index no longer lists.
  const pickArea = useCallback(
    (area: string | null) => {
      setAreaFilter(area)
      if (area && decision.area !== area) {
        const firstInArea = DECISIONS.findIndex((d) => d.area === area)
        if (firstInArea >= 0) select(firstInArea)
      }
    },
    [decision.area, select],
  )

  // Prev/Next step through the current (possibly filtered) view, wrapping around.
  const step = useCallback(
    (dir: 1 | -1) => {
      if (visible.length === 0) return
      const here = pos < 0 ? 0 : pos
      const nextId = visible[(here + dir + visible.length) % visible.length].id
      select(DECISIONS.findIndex((d) => d.id === nextId))
    },
    [visible, pos, select],
  )

  return (
    <>
      <Seo
        title="Decisions"
        description="The honest trade-offs behind this site — each call stated as a thing chosen over a real alternative, with the reason and the cost both named. Every one checkable against the repo."
      />

      {/* INTRO */}
      <header className="mx-auto w-full max-w-5xl px-6 pb-14 pt-36 sm:pt-44">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <Eyebrow>Judgement, not just output</Eyebrow>
        </motion.div>
        <h1 className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">
          <SplitText as="span" text="The calls" trigger="mount" className="block" />
          <SplitText as="span" text="behind the site." trigger="mount" delay={0.12} gradient className="block" />
        </h1>
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
          className="mt-8 max-w-2xl text-lg leading-relaxed text-white/60"
        >
          Not what got made and not how — the forks where two reasonable options existed and one
          was taken on purpose.{' '}
          <AnimatedCounter value={DECISION_COUNT} className="font-semibold tabular-nums text-white/80" />{' '}
          of them, each a call made building this very site:
          the thing chosen, the thing passed over, the reason, and the honest cost. A decision with
          no downside was never a decision, so the cost is named too. Every one is checkable against
          the repo.
        </motion.p>
      </header>

      {/* THE FORKS — index + detail */}
      <section className="mx-auto w-full max-w-5xl px-6 pb-8">
        <Reveal>
          <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
            {/* left: the area filter + the index of calls */}
            <div className="lg:sticky lg:top-28 lg:self-start">
              <AreaFilter active={areaFilter} onPick={pickArea} total={DECISIONS.length} />
              <div className="mt-4">
                <DecisionIndex
                  items={visible}
                  activeId={decision.id}
                  onSelect={select}
                  tabIdFor={tabIdFor}
                  panelId={panelId}
                />
              </div>
            </div>

            {/* right: the selected call in full */}
            <div className="rounded-[2rem] border border-white/10 bg-white/[0.02] p-6 sm:p-9">
              <AnimatePresence mode="wait">
                <motion.div
                  key={decision.id}
                  id={panelId}
                  role="tabpanel"
                  aria-labelledby={tabIdFor(decision.id)}
                  tabIndex={0}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="outline-none"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-display text-sm font-semibold tabular-nums text-[#DCF87C]">
                      {decision.index}
                    </span>
                    <span className="rounded-full border border-white/12 px-2.5 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-white/45">
                      {decision.area}
                    </span>
                  </div>

                  <h2 className="mt-4 font-display text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">
                    <GradientText>{decision.claim}</GradientText>
                  </h2>

                  <div className="mt-7">
                    <Fork decision={decision} reduce={reduce} />
                  </div>

                  <p className="mt-7 max-w-2xl leading-relaxed text-white/65">{decision.body}</p>

                  <div className="mt-7 rounded-2xl border border-white/10 bg-black/20 p-5">
                    <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-white/40">
                      The cost
                    </p>
                    <p className="mt-2 leading-relaxed text-white/60">{decision.cost}</p>
                  </div>

                  {decision.evidence && (
                    <Link
                      to={decision.evidence.to}
                      className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#DCF87C] underline-offset-4 transition-opacity hover:opacity-80"
                    >
                      {decision.evidence.label}
                      <span aria-hidden>-&gt;</span>
                    </Link>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Stepper — a steady position marker that does not crossfade
                  with the panel, so the reader keeps their place while the call
                  changes beneath it. Prev/Next wrap around and keep the hash in
                  step, matching the arrow-key behaviour of the index. */}
              <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous decision"
                  className="group inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-sm font-semibold text-white/70 outline-none transition-colors hover:border-white/25 hover:text-white focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
                >
                  <span aria-hidden className="transition-transform group-hover:-translate-x-0.5">
                    &lt;-
                  </span>
                  Prev
                </button>
                <span className="font-display text-sm font-semibold tabular-nums text-white/40">
                  <span className="text-[#DCF87C]">{String(pos < 0 ? 1 : pos + 1).padStart(2, '0')}</span>
                  <span className="px-1.5 text-white/25">/</span>
                  {String(visible.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next decision"
                  className="group inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-sm font-semibold text-white/70 outline-none transition-colors hover:border-white/25 hover:text-white focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
                >
                  Next
                  <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                    -&gt;
                  </span>
                </button>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.05}>
          <p className="mt-5 px-1 text-sm text-white/40">
            Filter by the kind of call, pick one, or step through with the arrow keys. Deep-linkable
            &mdash; every decision has its own anchor.
          </p>
        </Reveal>
      </section>

      {/* CLOSE */}
      <section className="mx-auto w-full max-w-5xl px-6 py-16">
        <Reveal>
          <Eyebrow>Why show the trade-offs</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-6 max-w-2xl font-display text-2xl font-semibold leading-snug tracking-tight text-white sm:text-3xl">
            A finished thing hides its forks. This one keeps them in view.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-5 max-w-2xl leading-relaxed text-white/55">
            Anyone can list what they shipped. The harder, more honest thing is to show where the
            road forked and say why it went one way and not the other — and what that choice cost.
            That is the part of the work that does not photograph: the judgement. It is the same
            judgement that carries across any product, which is the whole point of putting it here
            rather than behind one.
          </p>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="mt-9 flex flex-wrap gap-3">
            <MagneticButton
              href="/process"
              className="rounded-full bg-[#DCF87C] px-7 py-3.5 font-semibold text-black"
            >
              How a piece gets made
            </MagneticButton>
            <Link
              to="/principles"
              className="rounded-full border border-white/15 px-7 py-3.5 font-semibold text-white transition-colors hover:bg-white/[0.06]"
            >
              The beliefs underneath
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  )
}
