import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SplitText } from '../components/SplitText'
import { Aurora } from '../components/Aurora'
import { CodeBlock } from '../components/CodeBlock'
import { Seo } from '../components/Seo'
import { SPECIMENS, SPECIMEN_COUNT, type Specimen } from '../data/anatomy'
import { COMPONENT_COUNT } from '../data/stats'
// The live specimens — the very components whose source sits beside them. The
// page renders the real thing, never a picture of it.
import { ShinyText } from '../components/ShinyText'
import { RotatingWord } from '../components/RotatingWord'
import { DecryptedText } from '../components/DecryptedText'
import { Reveal as RevealDemo } from '../components/Reveal'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { MagneticButton } from '../components/MagneticButton'
import { TiltCard } from '../components/TiltCard'
import { Marquee } from '../components/Marquee'

const EASE = [0.16, 1, 0.3, 1] as const

// The live demo for each specimen, keyed by id. Each one is the actual
// component, given a real (honest) prop or two — a number that is genuinely the
// component count, phrases that are true of the work. `nonce` is bumped by the
// Replay control to remount the subtree, so the scroll-in animations (Reveal,
// AnimatedCounter) can be watched again from the top.
function Demo({ id, nonce }: { id: string; nonce: number }) {
  switch (id) {
    case 'gradient':
      return (
        <GradientText className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
          Made, not assembled
        </GradientText>
      )
    case 'shiny':
      return (
        <div className="flex flex-col items-center gap-3 text-center">
          <ShinyText tone="lime" className="text-xs font-semibold uppercase tracking-[0.24em]">
            Shipping in the open
          </ShinyText>
          <ShinyText className="text-sm font-medium">
            A band of light, passing through
          </ShinyText>
        </div>
      )
    case 'rotating':
      return (
        <span className="font-display text-3xl font-semibold sm:text-4xl">
          Built for{' '}
          <RotatingWord words={['the device', 'the browser', 'the details', 'people']} />
        </span>
      )
    case 'split':
      return (
        <SplitText
          key={nonce}
          as="span"
          text="Made character by character"
          trigger="mount"
          gradient
          className="block text-center font-display text-3xl font-semibold leading-tight sm:text-4xl"
        />
      )
    case 'decrypted':
      return (
        <DecryptedText
          key={nonce}
          text="RESOLVING FROM NOISE"
          className="font-mono text-2xl font-semibold tracking-tight text-[#DCF87C] sm:text-3xl"
        />
      )
    case 'reveal':
      return (
        <RevealDemo key={nonce} className="w-full max-w-sm">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
            <p className="font-display text-xl font-semibold text-white/90">I arrived from below</p>
            <p className="mt-2 text-sm text-white/50">Faded and lifted into place — once. Replay to watch again.</p>
          </div>
        </RevealDemo>
      )
    case 'counter':
      return (
        <div key={nonce} className="text-center">
          <AnimatedCounter
            value={COMPONENT_COUNT}
            className="font-display text-6xl font-bold tracking-tight text-[#DCF87C] sm:text-7xl"
          />
          <p className="mt-3 text-sm text-white/50">hand-built components, counted up from zero</p>
        </div>
      )
    case 'magnetic':
      return (
        <MagneticButton className="rounded-full bg-[#DCF87C] px-7 py-3.5 text-sm font-semibold text-black shadow-[0_0_40px_-8px_rgba(220,248,124,0.6)]">
          Pull toward me
        </MagneticButton>
      )
    case 'tilt':
      return (
        <TiltCard className="w-full max-w-xs p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]/80">Tilt</p>
          <p className="mt-3 font-display text-2xl font-semibold text-white/90">Lean in</p>
          <p className="mt-2 text-sm text-white/50">Move the cursor across me. The glare follows; the content lifts off the card.</p>
        </TiltCard>
      )
    case 'marquee':
      return (
        <Marquee className="w-full [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
          {['Craft', 'Motion', 'Typography', 'Detail', 'Reduced motion', 'By hand'].map((label) => (
            <span
              key={label}
              className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-2.5 text-base font-medium text-white/75"
            >
              {label}
            </span>
          ))}
        </Marquee>
      )
    default:
      return null
  }
}

// Which demos reward a replay (they animate on mount / scroll-in).
const REPLAYABLE = new Set(['reveal', 'counter', 'split', 'decrypted'])

function TagChips({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((t) => (
        <li
          key={t}
          className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/60"
        >
          {t}
        </li>
      ))}
    </ul>
  )
}

function Panel({ spec, reduce }: { spec: Specimen; reduce: boolean | null }): ReactNode {
  const [nonce, setNonce] = useState(0)
  const canReplay = REPLAYABLE.has(spec.id)

  return (
    <div
      role="tabpanel"
      id={`panel-${spec.id}`}
      aria-labelledby={`tab-${spec.id}`}
      className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start"
    >
      {/* LEFT — the living thing */}
      <div className="flex flex-col gap-5">
        <div className="relative flex min-h-[15rem] items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-8">
          {/* a faint grid so the stage reads as a workbench, not an empty box */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.5] [background-image:linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]"
          />
          <div className="relative flex w-full items-center justify-center">
            <Demo id={spec.id} nonce={nonce} />
          </div>
          {canReplay && (
            <button
              type="button"
              onClick={() => setNonce((n) => n + 1)}
              className="absolute bottom-3 right-3 rounded-full border border-white/12 bg-black/40 px-3 py-1 text-xs font-medium text-white/60 backdrop-blur transition-colors hover:border-[#DCF87C]/40 hover:text-white/90"
            >
              Replay
            </button>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]/75">
            The idea
          </p>
          <p className="mt-2 font-display text-xl font-medium leading-snug text-white/90">
            {spec.idea}
          </p>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-white/60">{spec.note}</p>
        </div>

        <TagChips tags={spec.tags} />
      </div>

      {/* RIGHT — the exact source. min-w-0 lets the CodeBlock's own
          overflow-x-auto scroller take long lines instead of the source's
          max-content widening the grid track and scrolling the whole page. */}
      <div className="min-w-0 lg:sticky lg:top-24">
        <CodeBlock
          code={spec.source}
          filename={`src/components/${spec.filename}`}
          highlightLines={reduce ? [] : spec.highlightLines}
        />
      </div>
    </div>
  )
}

export default function Anatomy() {
  const reduce = useReducedMotion()
  const [active, setActive] = useState<string>(SPECIMENS[0].id)
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  // Deep-link: open on the specimen named in the hash (/anatomy#magnetic), and
  // keep the hash in step as the reader moves — via replaceState, so it never
  // adds history entries or jumps the scroll position the way a router nav to a
  // hash would.
  useEffect(() => {
    const fromHash = window.location.hash.replace('#', '')
    if (fromHash && SPECIMENS.some((s) => s.id === fromHash)) setActive(fromHash)
  }, [])

  const select = useCallback((id: string, focus = false) => {
    setActive(id)
    try {
      window.history.replaceState(null, '', `#${id}`)
    } catch {
      /* history blocked — selection still works */
    }
    if (focus) tabRefs.current[id]?.focus()
  }, [])

  // Roving arrow-key navigation across the tablist, per the ARIA tabs pattern.
  const onKey = (e: React.KeyboardEvent, i: number) => {
    let next = i
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % SPECIMEN_COUNT
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + SPECIMEN_COUNT) % SPECIMEN_COUNT
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = SPECIMEN_COUNT - 1
    else return
    e.preventDefault()
    select(SPECIMENS[next].id, true)
  }

  const activeSpec = SPECIMENS.find((s) => s.id === active) ?? SPECIMENS[0]

  return (
    <>
      <Seo
        title="Anatomy"
        description="Read the source. A handful of the site's own hand-built components, each shown live beside its exact source code — pulled verbatim from the repo, never a screenshot. Proof that the work is made, not assembled."
      />

      {/* HERO */}
      <header className="relative isolate overflow-hidden px-6 pb-10 pt-36 sm:pt-44">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-55 [mask-image:radial-gradient(ellipse_at_50%_24%,black,transparent_72%)]"
        >
          <Aurora />
        </div>
        <div className="mx-auto w-full max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <Eyebrow>Anatomy</Eyebrow>
          </motion.div>
          <h1 className="mt-6 font-display text-5xl font-bold leading-[1.04] tracking-tight sm:text-7xl">
            <SplitText as="span" text="Read the" trigger="mount" delay={0.1} className="block" />
            <SplitText as="span" text="source." gradient trigger="mount" delay={0.3} className="block" />
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: EASE }}
            className="mt-7 max-w-xl text-lg leading-relaxed text-white/60"
          >
            The site keeps saying the work is <GradientText>made, not assembled</GradientText>. Here is
            the receipt. A few of its own components, each running live beside the exact file it lives
            in — imported verbatim from the repo, so the code you read is the code that draws the demo.
            If a component changes, this page changes with it. There is no second copy to drift.
          </motion.p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="mt-5 text-sm text-white/40"
          >
            {SPECIMEN_COUNT} specimens, drawn from the {COMPONENT_COUNT} hand-built components in the{' '}
            <Link to="/library" className="text-white/70 underline-offset-4 hover:text-[#DCF87C] hover:underline">
              library
            </Link>
            .
          </motion.p>
        </div>
      </header>

      {/* SPECIMENS */}
      <section className="px-6 pb-28">
        <div className="mx-auto w-full max-w-5xl">
          {/* Tablist — the specimen selector */}
          <div
            role="tablist"
            aria-label="Components"
            className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {SPECIMENS.map((s, i) => {
              const isActive = s.id === active
              return (
                <button
                  key={s.id}
                  ref={(el) => {
                    tabRefs.current[s.id] = el
                  }}
                  role="tab"
                  id={`tab-${s.id}`}
                  aria-selected={isActive}
                  aria-controls={`panel-${s.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => select(s.id)}
                  onKeyDown={(e) => onKey(e, i)}
                  className="relative shrink-0 rounded-full px-4 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
                >
                  {isActive && (
                    <motion.span
                      layoutId={reduce ? undefined : 'anatomy-pill'}
                      className="absolute inset-0 -z-10 rounded-full border border-[#DCF87C]/30 bg-[#DCF87C]/10"
                      transition={{ duration: 0.3, ease: EASE }}
                    />
                  )}
                  <span className={isActive ? 'text-[#DCF87C]' : 'text-white/55 hover:text-white/85'}>
                    {s.name}
                  </span>
                </button>
              )
            })}
          </div>

          {/* The active specimen */}
          <div className="mt-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSpec.id}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.32, ease: EASE }}
              >
                <Panel spec={activeSpec} reduce={reduce} />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Close — point back out at the breadth, not at one project */}
          <Reveal className="mt-20 border-t border-white/10 pt-10">
            <p className="max-w-2xl text-lg leading-relaxed text-white/60">
              Everything on this site is built this way — small pieces you can hold in your head, each
              one honest about what it does and quiet about what it does not. The whole set is in the{' '}
              <Link to="/library" className="text-white/80 underline-offset-4 hover:text-[#DCF87C] hover:underline">
                library
              </Link>
              , playable in the{' '}
              <Link to="/playground" className="text-white/80 underline-offset-4 hover:text-[#DCF87C] hover:underline">
                playground
              </Link>
              , and the thinking behind the motion is in{' '}
              <Link to="/craft" className="text-white/80 underline-offset-4 hover:text-[#DCF87C] hover:underline">
                on motion
              </Link>
              .
            </p>
          </Reveal>
        </div>
      </section>
    </>
  )
}
