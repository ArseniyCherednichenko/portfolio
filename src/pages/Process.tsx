import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SplitText } from '../components/SplitText'
import { MagneticButton } from '../components/MagneticButton'
import { Seo } from '../components/Seo'
import { PROCESS_STAGES, PROCESS_STAGE_COUNT, type ProcessStage } from '../data/process'
import { DISCIPLINES } from '../data/disciplines'

const EASE = [0.16, 1, 0.3, 1] as const

// Resolve a discipline id to its label and accent, so the chips on each stage
// stay in step with the range page rather than hard-coding a second copy.
function disciplineOf(id: string): { tag: string; accent: string } {
  const d = DISCIPLINES.find((x) => x.id === id)
  return d ? { tag: d.tag, accent: d.accent } : { tag: id, accent: '#DCF87C' }
}

// The rail of stages — a real tablist. The whole row is one control group: a
// roving focus moves with the arrow keys, Home/End jump to the ends, and the
// panel below is the matching tabpanel. Horizontal from sm up, a vertical spine
// on phones. The nodes sit on a hairline with a lime fill drawn up to the
// active one, so the rail reads as a path being walked.
function StageRail({
  stages,
  active,
  onSelect,
  tabId,
  panelId,
}: {
  stages: readonly ProcessStage[]
  active: number
  onSelect: (i: number) => void
  tabId: (i: number) => string
  panelId: string
}) {
  const reduce = useReducedMotion()
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const last = stages.length - 1
      let next = active
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = active >= last ? 0 : active + 1
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = active <= 0 ? last : active - 1
      else if (e.key === 'Home') next = 0
      else if (e.key === 'End') next = last
      else return
      e.preventDefault()
      onSelect(next)
      refs.current[next]?.focus()
    },
    [active, stages.length, onSelect],
  )

  return (
    <div
      role="tablist"
      aria-label="The stages of the loop"
      aria-orientation="horizontal"
      onKeyDown={onKeyDown}
      className="relative"
    >
      {/* The rail line, laid behind the nodes. A vertical spine in the left
          gutter on phones; a horizontal rule through the node centres from sm up. */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-[11px] top-[14px] bottom-[14px] w-px bg-white/12 sm:bottom-auto sm:left-[14px] sm:right-[14px] sm:top-[22px] sm:h-px sm:w-auto"
      />

      {/* A travelling light that runs the horizontal rail and wraps — the loop
          made visible as motion rather than only stated. It never stops at the
          end; it re-enters at the start, the way the work returns to the next
          question. Dropped under reduced motion and on the phone spine. */}
      {!reduce && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute top-[17px] hidden h-[11px] w-10 rounded-full bg-[#DCF87C] blur-[6px] sm:block"
          initial={{ left: '-2.5rem', opacity: 0 }}
          animate={{ left: ['-2.5rem', '100%'], opacity: [0, 0.8, 0.8, 0] }}
          transition={{
            duration: 4.4,
            times: [0, 0.08, 0.9, 1],
            ease: 'linear',
            repeat: Infinity,
            repeatDelay: 0.6,
          }}
        />
      )}

      <ol className="relative flex flex-col gap-2 sm:flex-row sm:gap-0">
        {stages.map((stage, i) => {
          const isActive = i === active
          return (
            <li key={stage.id} className="relative flex-1 pl-9 sm:pl-0 sm:pt-0">
              <button
                ref={(el) => {
                  refs.current[i] = el
                }}
                role="tab"
                id={tabId(i)}
                aria-selected={isActive}
                aria-controls={isActive ? panelId : undefined}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onSelect(i)}
                className="group flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 sm:flex-col sm:items-center sm:gap-2 sm:px-1 sm:text-center"
              >
                {/* node on the rail */}
                <span
                  aria-hidden
                  className="absolute left-[6px] top-[9px] grid h-[11px] w-[11px] place-items-center rounded-full border-2 border-[#0A0A0A] transition-all duration-300 sm:static sm:left-auto sm:top-auto sm:mx-auto"
                  style={{
                    backgroundColor: isActive ? '#DCF87C' : 'rgba(255,255,255,0.28)',
                    boxShadow: isActive ? '0 0 0 4px rgba(220,248,124,0.15)' : 'none',
                    transform: isActive ? 'scale(1.3)' : 'scale(1)',
                  }}
                />
                <span className="min-w-0 sm:mt-3">
                  <span
                    className="block font-display text-[0.7rem] font-semibold tabular-nums transition-colors"
                    style={{ color: isActive ? '#DCF87C' : 'rgba(255,255,255,0.3)' }}
                  >
                    {stage.index}
                  </span>
                  <span
                    className={`block font-display text-base font-semibold tracking-tight transition-colors sm:text-[0.95rem] ${
                      isActive ? 'text-white' : 'text-white/55 group-hover:text-white/80'
                    }`}
                  >
                    {stage.name}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {/* The loop seam — a line from the last stage back to the first, so the
          rail reads as a ring rather than a dead-ending row. */}
      <div className="mt-4 flex items-center justify-end gap-2 pr-1 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white/35">
        <span aria-hidden className="h-px w-8 bg-gradient-to-l from-[#DCF87C]/50 to-transparent" />
        <span>Ship feeds the next Understand</span>
        <span aria-hidden className="text-[#DCF87C]">&#8631;</span>
      </div>
    </div>
  )
}

export default function Process() {
  const reduce = useReducedMotion()
  const [active, setActive] = useState(0)
  const stage = PROCESS_STAGES[active]
  const panelId = 'process-stage-panel'
  const tabId = (i: number) => `process-stage-tab-${PROCESS_STAGES[i].id}`

  // Open on a deep-link hash (e.g. /process#refine) and keep focus sane.
  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    if (!hash) return
    const idx = PROCESS_STAGES.findIndex((s) => s.id === hash)
    if (idx >= 0) setActive(idx)
  }, [])

  return (
    <>
      <Seo
        title="In the making"
        description="The loop Arseniy Cherednichenko runs on any one piece of work — understand, sketch, prototype, build, refine, ship — and back again. The worked example is this site itself."
      />

      {/* INTRO */}
      <header className="mx-auto w-full max-w-4xl px-6 pb-14 pt-36 sm:pt-44">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <Eyebrow>In the making</Eyebrow>
        </motion.div>
        <h1 className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">
          <SplitText as="span" text="How the work" trigger="mount" className="block" />
          <SplitText as="span" text="gets made." trigger="mount" delay={0.12} gradient className="block" />
        </h1>
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
          className="mt-8 max-w-2xl text-lg leading-relaxed text-white/60"
        >
          Not a biography and not a project — the method underneath all of them. One loop,
          run on every piece: a question, a rough shape, a prototype you can feel, the real
          build, the refinement nobody names, and shipping it in the open. Then it starts
          again. The honest worked example is this very page, built the same way.
        </motion.p>
      </header>

      {/* THE LOOP — interactive rail + detail */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-8">
        <Reveal>
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.02] p-6 sm:p-9">
            <StageRail
              stages={PROCESS_STAGES}
              active={active}
              onSelect={setActive}
              tabId={tabId}
              panelId={panelId}
            />

            <div className="mt-8 border-t border-white/10 pt-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={stage.id}
                  id={panelId}
                  role="tabpanel"
                  aria-labelledby={tabId(active)}
                  tabIndex={0}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="outline-none"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-display text-sm font-semibold tabular-nums text-[#DCF87C]">
                      {stage.index}
                    </span>
                    <span className="rounded-full border border-white/12 px-2.5 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-white/45">
                      {stage.tag}
                    </span>
                  </div>

                  <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
                    <GradientText>{stage.question}</GradientText>
                  </h2>
                  <p className="mt-3 text-lg font-medium leading-snug text-white/80">{stage.lede}</p>
                  <p className="mt-5 max-w-2xl leading-relaxed text-white/60">{stage.body}</p>

                  <div className="mt-7 grid gap-8 sm:grid-cols-[1fr_auto]">
                    <ul className="space-y-2.5">
                      {stage.does.map((d) => (
                        <li key={d} className="flex items-start gap-3 text-[0.95rem] leading-snug text-white/70">
                          <span aria-hidden className="mt-[0.45rem] h-1 w-4 shrink-0 rounded-full bg-[#DCF87C]/60" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="sm:text-right">
                      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-white/35">
                        Leans on
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2 sm:justify-end">
                        {stage.disciplines.map((id) => {
                          const { tag, accent } = disciplineOf(id)
                          return (
                            <Link
                              key={id}
                              to={`/range/${id}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-white/70 transition-colors hover:border-white/25 hover:text-white"
                            >
                              <span
                                aria-hidden
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: accent }}
                              />
                              {tag}
                            </Link>
                          )
                        })}
                      </div>
                      {stage.evidence && (
                        <Link
                          to={stage.evidence.to}
                          className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#DCF87C] underline-offset-4 transition-opacity hover:opacity-80"
                        >
                          {stage.evidence.label}
                          <span aria-hidden className="transition-transform">-&gt;</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.05}>
          <p className="mt-5 px-1 text-sm text-white/40">
            Pick a stage, or step through with the arrow keys. Deep-linkable — every stage has its
            own anchor.
          </p>
        </Reveal>
      </section>

      {/* THE OPEN LOOP — the page proves itself */}
      <section className="mx-auto w-full max-w-4xl px-6 py-16">
        <Reveal>
          <Eyebrow>Proof, not a diagram</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-6 max-w-2xl font-display text-2xl font-semibold leading-snug tracking-tight text-white sm:text-3xl">
            This page is the loop running once.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-5 max-w-2xl leading-relaxed text-white/55">
            It started as a question about what was missing from the site, got sketched rough,
            prototyped in code until the rail felt right, built against the same data the range
            is drawn from, refined down to the reduced-motion and keyboard states — and shipped,
            in the open, as one commit among many. The changelog has the receipts.
          </p>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="mt-9 flex flex-wrap gap-3">
            <MagneticButton
              href="/changelog"
              className="rounded-full bg-[#DCF87C] px-7 py-3.5 font-semibold text-black"
            >
              Read the build log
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
