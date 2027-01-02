import { useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { WaveText } from '../components/WaveText'
import { Iridescence } from '../components/Iridescence'
import { CompareSlider } from '../components/CompareSlider'
import { Permalink } from '../components/Permalink'
import { SectionNav, type SectionLink } from '../components/SectionNav'
import { TracingBeam } from '../components/TracingBeam'
import { EasingScrub } from '../components/EasingScrub'
import { Seo } from '../components/Seo'
import { COMPONENT_COUNT } from '../data/stats'

const EASE = [0.16, 1, 0.3, 1] as const
const LIME = '#DCF87C'

// A small segmented toggle used across the demos so every control on the page
// reads the same. Purely presentational — the parent owns the state.
function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: ReadonlyArray<{ value: T; label: string }>
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1"
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className="relative rounded-full px-4 py-1.5 text-sm font-semibold transition-colors"
          >
            {active && (
              <motion.span
                layoutId={`seg-${label}`}
                className="absolute inset-0 rounded-full bg-[#DCF87C]"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className={`relative z-10 ${active ? 'text-black' : 'text-white/60'}`}>
              {o.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// A pill that replays a demo. Reused so the affordance is consistent.
function Replay({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white"
    >
      <span aria-hidden>&#8635;</span>
      Play again
    </button>
  )
}

// The frame every demo sits in: a title, a one-line reading of what to notice,
// the controls, and the stage. Keeps the four demos visually consistent.
function Demo({
  id,
  n,
  title,
  claim,
  controls,
  children,
}: {
  id: string
  n: string
  title: string
  claim: string
  controls: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Reveal id={id} className="scroll-mt-28">
      <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-7 sm:p-9">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          {/* The title is its own deep-link waypoint — a chain glyph reveals on
              hover/focus and copies the link to this belief, the same idiom the
              section eyebrows use elsewhere on the site. */}
          <div className="group flex items-start gap-2">
            <div>
              <span className="font-mono text-xs text-[#DCF87C]">{n}</span>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
            </div>
            <Permalink id={id} label={title} className="mt-1.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#DCF87C]/70 opacity-0 outline-none transition-[opacity,color] duration-200 hover:text-[#DCF87C] focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 group-hover:opacity-100 group-focus-within:opacity-100 max-md:opacity-70" />
          </div>
          {controls}
        </div>
        <p className="mt-4 max-w-xl leading-relaxed text-white/55">{claim}</p>
        <div className="mt-8">{children}</div>
      </section>
    </Reveal>
  )
}

// 01 — Easing. The same 900ms travel, run linear or on the site's signature
// curve, with the two curves drawn so you can see the shape you just felt.
function EasingDemo() {
  const reduce = useReducedMotion()
  const [mode, setMode] = useState<'linear' | 'eased'>('eased')
  const [run, setRun] = useState(0)
  const eased = mode === 'eased'
  return (
    <>
      <div className="grid gap-8 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="space-y-5">
          {(['linear', 'eased'] as const).map((m) => {
            const isRow = m === mode
            return (
              <div key={m} className="flex items-center gap-4">
                <span className="w-16 shrink-0 font-mono text-xs text-white/40">{m}</span>
                <div className="relative h-2 flex-1 rounded-full bg-white/[0.06]">
                  {isRow && (
                    <motion.span
                      key={run}
                      className="absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-[#DCF87C] shadow-[0_0_18px_rgba(220,248,124,0.6)]"
                      initial={{ left: reduce ? '100%' : '0%' }}
                      animate={{ left: 'calc(100% - 16px)' }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { duration: 0.9, ease: m === 'eased' ? EASE : 'linear' }
                      }
                    />
                  )}
                </div>
              </div>
            )
          })}
        </div>
        {/* The curve you selected, drawn in a unit square (y flips up). */}
        <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0" aria-hidden>
          <line x1="0" y1="100" x2="100" y2="100" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          <line x1="0" y1="0" x2="0" y2="100" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          <path d="M0,100 L100,0" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
          <motion.path
            d="M0,100 C16,0 30,0 100,0"
            fill="none"
            stroke={LIME}
            strokeWidth="2.5"
            strokeLinecap="round"
            animate={{ opacity: eased ? 1 : 0.15, pathLength: 1 }}
            transition={{ duration: 0.4, ease: EASE }}
          />
        </svg>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Segmented
          label="easing"
          value={mode}
          onChange={(v) => {
            setMode(v)
            setRun((r) => r + 1)
          }}
          options={[
            { value: 'linear', label: 'Linear' },
            { value: 'eased', label: 'Eased' },
          ]}
        />
        <Replay onClick={() => setRun((r) => r + 1)} />
      </div>
    </>
  )
}

// 02 — Spring, not snap. Drag the tile aside and let go; it returns on a
// spring or a fixed tween. The difference is entirely in the release.
function SpringDemo() {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const [mode, setMode] = useState<'spring' | 'tween'>('spring')
  const back = () => {
    if (reduce) {
      x.set(0)
      return
    }
    animate(
      x,
      0,
      mode === 'spring'
        ? { type: 'spring', stiffness: 320, damping: 16 }
        : { type: 'tween', duration: 0.32, ease: EASE },
    )
  }
  return (
    <>
      <div className="relative flex h-32 items-center justify-center rounded-2xl border border-white/[0.06] bg-[radial-gradient(circle_at_center,rgba(220,248,124,0.05),transparent_70%)]">
        <div className="pointer-events-none absolute h-14 w-14 rounded-2xl border border-dashed border-white/15" />
        <motion.button
          type="button"
          drag={reduce ? false : 'x'}
          dragConstraints={{ left: -130, right: 130 }}
          dragElastic={0.35}
          onDragEnd={back}
          style={{ x }}
          whileTap={{ cursor: 'grabbing' }}
          className="relative z-10 flex h-14 w-14 cursor-grab touch-none items-center justify-center rounded-2xl bg-[#DCF87C] text-xs font-bold text-black"
          aria-label="Drag me sideways, then release"
        >
          drag
        </motion.button>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Segmented
          label="return"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'spring', label: 'Spring' },
            { value: 'tween', label: 'Tween' },
          ]}
        />
        <span className="text-sm text-white/40">
          {reduce ? 'Reduced motion is on, so it just returns.' : 'Drag it, then let go.'}
        </span>
      </div>
    </>
  )
}

// 03 — Stagger. Six bars arrive all at once or one after another. Staggering
// gives the eye an order to read, so the group feels composed, not dumped.
function StaggerDemo() {
  const reduce = useReducedMotion()
  const [staggered, setStaggered] = useState(true)
  const [run, setRun] = useState(0)
  const bars = [0, 1, 2, 3, 4, 5]
  return (
    <>
      <div key={run} className="flex h-32 items-end gap-3">
        {bars.map((i) => (
          <motion.div
            key={i}
            className="flex-1 rounded-t-lg bg-gradient-to-t from-[#DCF87C]/25 to-[#DCF87C]"
            initial={{ height: reduce ? `${30 + i * 11}%` : '0%', opacity: reduce ? 1 : 0 }}
            animate={{ height: `${30 + i * 11}%`, opacity: 1 }}
            transition={
              reduce
                ? { duration: 0 }
                : { duration: 0.55, ease: EASE, delay: staggered ? i * 0.09 : 0 }
            }
          />
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Segmented
          label="timing"
          value={staggered ? 'stagger' : 'together'}
          onChange={(v) => {
            setStaggered(v === 'stagger')
            setRun((r) => r + 1)
          }}
          options={[
            { value: 'together', label: 'All at once' },
            { value: 'stagger', label: 'Staggered' },
          ]}
        />
        <Replay onClick={() => setRun((r) => r + 1)} />
      </div>
    </>
  )
}

// 04 — Respect the still. Every effect on this site has a calm path for people
// who ask their system to reduce motion. This demo lets you stand in both.
function ReducedMotionDemo() {
  const reduce = useReducedMotion()
  const [still, setStill] = useState<boolean>(!!reduce)
  const [run, setRun] = useState(0)
  return (
    <>
      <div key={run} className="grid gap-4 sm:grid-cols-3">
        {['Type', 'Surface', 'Field'].map((label, i) => (
          <motion.div
            key={label}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
            initial={still ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={still ? { duration: 0.25 } : { duration: 0.6, ease: EASE, delay: i * 0.1 }}
          >
            <span className="font-mono text-xs text-white/40">0{i + 1}</span>
            <p className="mt-2 font-display text-lg font-semibold text-white/85">{label}</p>
          </motion.div>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Segmented
          label="motion"
          value={still ? 'still' : 'full'}
          onChange={(v) => {
            setStill(v === 'still')
            setRun((r) => r + 1)
          }}
          options={[
            { value: 'full', label: 'In motion' },
            { value: 'still', label: 'Calm' },
          ]}
        />
        <Replay onClick={() => setRun((r) => r + 1)} />
      </div>
      <p className="mt-4 text-sm text-white/40">
        {reduce
          ? 'Your system asks for reduced motion, so the whole site already defaults to the calm path.'
          : 'The calm path is what plays automatically when a visitor asks their system to reduce motion.'}
      </p>
    </>
  )
}

// 05 — Structure, then surface. The site's own order of work, made draggable:
// the same card as its bare frame on one side and its finished, lit self on the
// other, with a seam you slide to trade one for the other. Build it well, then
// make it move — the two children are the same layout, only the finish differs.
function StructureSurfaceDemo() {
  return (
    <>
      <CompareSlider
        className="aspect-[16/10] w-full"
        beforeLabel="Structure"
        afterLabel="Surface"
        ariaLabel="Drag to compare the bare structure with the finished surface"
        before={
          // The frame: right blocks, right places, no finish yet.
          <div className="flex h-full w-full flex-col justify-between bg-[#0b0c09] p-6 sm:p-7">
            <div className="space-y-4">
              <div className="h-2.5 w-24 rounded-full border border-dashed border-white/25" />
              <div className="space-y-2.5">
                <div className="h-6 w-3/4 rounded bg-white/[0.08]" />
                <div className="h-6 w-1/2 rounded bg-white/[0.08]" />
              </div>
              <div className="space-y-2 pt-1">
                <div className="h-2 w-full rounded-full bg-white/[0.06]" />
                <div className="h-2 w-11/12 rounded-full bg-white/[0.06]" />
                <div className="h-2 w-3/5 rounded-full bg-white/[0.06]" />
              </div>
            </div>
            <div className="h-10 w-40 rounded-full border border-dashed border-white/25" />
          </div>
        }
        after={
          // The finish: the exact same frame, resolved with type, colour, glow.
          <div className="flex h-full w-full flex-col justify-between bg-[#0b0c09] bg-[radial-gradient(130%_130%_at_12%_8%,rgba(220,248,124,0.16),transparent_55%)] p-6 sm:p-7">
            <div className="space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#DCF87C]">
                Selected work
              </p>
              {/* This is mock UI inside the before/after demo, not a section
                  heading — a <p> keeps the look but stops it skipping h2->h4
                  in the page outline. */}
              <p className="font-display text-2xl font-bold leading-[1.05] tracking-tight text-white sm:text-3xl">
                A calm, fast
                <br />
                interface.
              </p>
              <p className="max-w-sm text-sm leading-relaxed text-white/55">
                Type, colour, and a little motion resolve the same frame into
                something you want to keep looking at.
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#DCF87C] px-5 py-2.5 text-sm font-semibold text-black">
              Read the case study
              <span aria-hidden>&#8594;</span>
            </span>
          </div>
        }
      />
      <p className="mt-6 text-sm text-white/40">
        Same layout on both sides. The bones are set first; the finish comes
        after. Drag the seam, or focus the handle and use the arrow keys.
      </p>
    </>
  )
}

// The notes on motion, in order — the SINGLE source for this page. The
// orientation rail, each note's number, and the count the copy states all
// derive from this one array, so adding or removing a note updates the rail,
// the numbering and the prose together and none of them can drift apart (this
// page in fact read "five" long after it had quietly grown to six).
interface CraftNote {
  id: string
  /** Short label for the right-side orientation rail. */
  label: string
  /** The note's heading. */
  title: string
  /** One line on what to notice. */
  claim: string
  /** The playable demonstration. */
  Component: React.ComponentType
}

const NOTES: readonly CraftNote[] = [
  {
    id: 'easing',
    label: 'Easing',
    title: 'Easing has a voice',
    claim:
      'Linear motion is a machine moving a thing from A to B. A good curve makes the same travel feel intentional — quick to commit, slow to settle. Watch the dot, then read the curve it followed.',
    Component: EasingDemo,
  },
  {
    id: 'scrub',
    label: 'Scrub',
    title: 'The curve, held still',
    claim:
      'The demo above plays the curve at speed; this one stops it. Take the play head anywhere in the move and read the gap between the clock and the output — the lesson felt a moment ago, now a number. Time runs even; the eased distance does not. The curve is the real one this whole site is built on.',
    Component: EasingScrub,
  },
  {
    id: 'springs',
    label: 'Spring',
    title: 'Spring, not snap',
    claim:
      'Real things have weight. When an element returns to rest, a spring carries a little of that physics — it overshoots and settles — where a fixed tween just arrives. Drag the tile and feel both.',
    Component: SpringDemo,
  },
  {
    id: 'stagger',
    label: 'Stagger',
    title: 'Stagger guides the eye',
    claim:
      'When a group of things appears all at once, the eye has nowhere to land. Offset each one by a beat and you hand the viewer an order to read them in. The group stops feeling dumped and starts feeling composed.',
    Component: StaggerDemo,
  },
  {
    id: 'reduced-motion',
    label: 'Reduced',
    title: 'Respect the still',
    claim:
      'Motion is a choice, and not everyone wants it. Every effect on this site has a calm path for anyone who asks their system to reduce motion — nothing essential lives in the animation. You can stand in both here.',
    Component: ReducedMotionDemo,
  },
  {
    id: 'structure',
    label: 'Structure',
    title: 'Structure, then surface',
    claim:
      'Nothing here is styled into existence. The layout is right first — the frame, the order, the spacing — and only then does the finish go on: type, colour, a little motion. Slide the seam and trade one for the other; the bones underneath are the same.',
    Component: StructureSurfaceDemo,
  },
]

// The orientation rail derives from the notes — one id + label per note, so it
// can never fall out of step with the demos it jumps between.
const SECTIONS: SectionLink[] = NOTES.map((note) => ({ id: note.id, label: note.label }))

// A tiny number-word helper so the copy can state the real count of notes from
// the array above instead of baking in a figure — the kind of figure that goes
// stale the moment a note is added, which is exactly how this page came to say
// "five" while showing six.
const NUMBER_WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six',
  'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
] as const
function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n)
}

export default function Craft() {
  // Stated counts derive from the one NOTES array, so the prose always matches
  // what the page actually shows. `countWordCap` opens a sentence; `countWord`
  // sits mid-sentence.
  const countWord = numberWord(NOTES.length)
  const countWordCap = countWord.charAt(0).toUpperCase() + countWord.slice(1)
  return (
    <>
      <Seo
        title="On motion"
        description="Notes on interface motion — small, playable demonstrations of the craft behind the animation on this site: easing (played at speed and held still to scrub), springs, stagger, respecting reduced motion, and structure before surface."
      />
      <SectionNav sections={SECTIONS} />
      <div className="mx-auto w-full max-w-4xl px-6 py-24 sm:py-32">
        {/* HEADER */}
        <header className="relative isolate max-w-2xl">
          {/* A breathing iridescent sheen behind the title — a fitting ambient
              layer for a page about motion. Radial-masked and dimmed so it
              fades into the dark and never competes with the copy. */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-x-6 -top-16 -z-10 h-72 opacity-40 [mask-image:radial-gradient(120%_80%_at_20%_30%,#000_0%,transparent_70%)]"
          >
            <Iridescence scale={13} speed={0.85} />
          </div>
          <Reveal>
            <Eyebrow>Notes on craft</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            {/* The page title demonstrates its own subject: the word rests
                flat and only rolls on a sine wave while the pointer is over it
                (trigger="hover"), so the hero is calm until you touch it. */}
            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.04] tracking-tight sm:text-7xl">
              On{' '}
              <WaveText
                text="motion."
                trigger="hover"
                amplitude={9}
                className="text-[#DCF87C]"
              />
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-7 text-lg leading-relaxed text-white/60">
              The About page tells you how I work. This one shows it. {countWordCap} beliefs I hold
              about interface motion, each one a small thing you can play with rather than a claim
              you have to take on trust. Move the controls. The difference is meant to be felt, not
              read.
            </p>
          </Reveal>
        </header>

        {/* DEMOS — threaded on a reading beam that draws down the margin as
            the notes scroll past, so the eye has a line to follow. */}
        <TracingBeam className="mt-16">
        <div className="space-y-8">
          {NOTES.map((note, i) => (
            <Demo
              key={note.id}
              id={note.id}
              n={String(i + 1).padStart(2, '0')}
              title={note.title}
              claim={note.claim}
              controls={null}
            >
              <note.Component />
            </Demo>
          ))}
        </div>
        </TracingBeam>

        {/* OUTRO */}
        <Reveal>
          <div className="mt-16 rounded-3xl border border-white/10 bg-white/[0.02] p-8 sm:p-10">
            <p className="max-w-xl font-display text-2xl font-semibold leading-snug text-white/85 sm:text-3xl">
              These {countWord} ideas run under every animation on the site.
            </p>
            <p className="mt-4 max-w-xl leading-relaxed text-white/55">
              The Playground is where they are put to work across {COMPONENT_COUNT} hand-built components.
              The work is where they ship.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/playground"
                className="rounded-full bg-[#DCF87C] px-6 py-3 font-semibold text-black transition-opacity hover:opacity-90"
              >
                See it applied
              </Link>
              <Link
                to="/work"
                className="rounded-full border border-white/15 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/[0.06]"
              >
                See the work
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </>
  )
}
