import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Seo } from '../components/Seo'
import { Aurora } from '../components/Aurora'
import { Beams } from '../components/Beams'
import { Threads } from '../components/Threads'
import { Lightning } from '../components/Lightning'
import { Iridescence } from '../components/Iridescence'
import { Particles } from '../components/Particles'
import { MeshGradient } from '../components/MeshGradient'
import { Squares } from '../components/Squares'
import { Orb } from '../components/Orb'
import { Meteors } from '../components/Meteors'
import { Dither } from '../components/Dither'
import { Caustics } from '../components/Caustics'
import { GradientText } from '../components/GradientText'
import { MagneticButton } from '../components/MagneticButton'
import { REEL, type ReelBackdrop, type ReelScene } from '../data/reel'

const EASE = [0.16, 1, 0.3, 1] as const

// How long the reel dwells on each scene when it is playing itself, before it
// advances. Six seconds is long enough to read the line and watch the backdrop
// breathe, short enough that the reel keeps moving.
const DWELL = 6000

// Spell a small count as a word for prose — so the one place that states the
// scene count reads from REEL.length and can never drift behind the data again.
const WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight',
  'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
  'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
] as const
function numberToWord(n: number): string {
  return WORDS[n] ?? String(n)
}

// Play / pause glyphs for the autoplay control — tiny, so they read cleanly
// inside the lime chip at any size.
function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" className="translate-x-[1px]">
      <path d="M3 2.5v11l10-5.5z" fill="currentColor" />
    </svg>
  )
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
    </svg>
  )
}

// Each backdrop is a real hand-built component, mounted full-bleed for its scene
// and only while that scene is on or next to the screen (see `live` below), so
// at most a couple of canvases ever run at once. A soft radial mask and a floor
// gradient keep every backdrop legible under the centred copy.
function Backdrop({ kind }: { kind: ReelBackdrop }) {
  switch (kind) {
    case 'aurora':
      return <Aurora scoped />
    case 'mesh':
      // MeshGradient fills its parent; strip the rounding for a full-bleed scene.
      return <MeshGradient rounded={false} className="absolute inset-0 h-full w-full" />
    case 'beams':
      return <Beams className="absolute inset-0" count={20} />
    case 'threads':
      return <Threads className="absolute inset-0" count={18} amplitude={16} />
    case 'lightning':
      return <Lightning className="absolute inset-0" count={6} />
    case 'iridescence':
      return <Iridescence className="absolute inset-0" />
    case 'particles':
      return <Particles className="absolute inset-0" />
    case 'squares':
      return <Squares className="absolute inset-0" />
    case 'dither':
      return <Dither className="absolute inset-0" />
    case 'caustics':
      return <Caustics className="absolute inset-0" />
    case 'meteors':
      return (
        <div className="absolute inset-0">
          <Meteors count={26} />
        </div>
      )
    case 'orb':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <Orb size={320} className="opacity-90" />
        </div>
      )
    default:
      return null
  }
}

function Scene({
  scene,
  index,
  total,
  live,
  registerRef,
}: {
  scene: ReelScene
  index: number
  total: number
  live: boolean
  registerRef: (el: HTMLElement | null) => void
}) {
  const reduce = useReducedMotion()
  const num = String(index + 1).padStart(2, '0')
  const totalStr = String(total).padStart(2, '0')
  // The reel opens on its title scene, so that first statement is the page's one
  // real <h1>; every scene after it is a peer section, so they stay <h2>. Without
  // this the whole page had no h1 and its outline started at level 2.
  const Statement = index === 0 ? motion.h1 : motion.h2

  return (
    <section
      id={`scene-${scene.id}`}
      ref={registerRef}
      data-scene={index}
      className="reel-scene relative flex min-h-[100svh] w-full snap-start items-center justify-center overflow-hidden"
    >
      {/* Live backdrop, mounted only near the viewport. A quiet placeholder tint
          holds the frame otherwise so nothing flashes on the way in. */}
      <div className="absolute inset-0 -z-10 bg-[#0A0A0A]">
        {live ? <Backdrop kind={scene.backdrop} /> : null}
      </div>
      {/* Legibility floor: darkened top/bottom so centred copy always holds. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,10,10,0.72)_0%,rgba(10,10,10,0.28)_38%,rgba(10,10,10,0.35)_62%,rgba(10,10,10,0.82)_100%)]"
      />

      <div className="relative mx-auto w-full max-w-3xl px-6 text-center">
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.6 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="font-mono text-xs uppercase tracking-[0.42em] text-[#DCF87C]"
        >
          {scene.eyebrow}
        </motion.p>

        <Statement
          initial={reduce ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.6 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.05 }}
          className="mx-auto mt-6 max-w-[16ch] font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl"
        >
          {scene.statement}
        </Statement>

        <motion.p
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.6 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.12 }}
          className="mx-auto mt-6 max-w-[52ch] text-base leading-relaxed text-white/70 sm:text-lg"
        >
          {scene.note}
        </motion.p>
      </div>

      {/* Corner metadata: scene number and the honest name of what's on show. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-6 pb-8 sm:px-10">
        <span className="font-mono text-xs tracking-[0.3em] text-white/45">
          {num} <span className="text-white/25">/ {totalStr}</span>
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-white/40">
          {scene.made}
        </span>
      </div>
    </section>
  )
}

// The /reel page: "The reel" — an art-directed run of full-screen scenes, each a
// real backdrop component paired with one line of how I think about making
// things. Deliberately not the Playground (a lab with controls): this is a
// designed sequence, a showreel and a small manifesto, that centres the point of
// view rather than any one project. Snap-scrolls between scenes, arrow-key and
// dot navigable, and mounts each heavy backdrop only near the viewport.
export default function Reel() {
  const reduce = useReducedMotion()
  const navigate = useNavigate()
  const total = REEL.length
  const [active, setActive] = useState(0)
  // Is the reel playing itself? Only ever true when motion is allowed — the
  // control that sets it is not rendered under reduced motion.
  const [playing, setPlaying] = useState(false)
  const sceneRefs = useRef<(HTMLElement | null)[]>([])

  // Track the scene whose middle is nearest the viewport centre — exactly one is
  // "active" at a time, driving the rail, the counter, and which backdrops live.
  useEffect(() => {
    const els = sceneRefs.current.filter(Boolean) as HTMLElement[]
    if (els.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.scene)
            if (!Number.isNaN(idx)) setActive(idx)
          }
        })
      },
      // A thin band across the viewport centre: a scene flips active as its
      // middle crosses the midline, so the reading state matches what you see.
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  // Proximity scroll-snap, scoped to this page and skipped under reduced motion
  // so it never fights an intentional slow scroll. Restored on unmount.
  useEffect(() => {
    if (reduce) return
    const root = document.documentElement
    const prev = root.style.scrollSnapType
    root.style.scrollSnapType = 'y proximity'
    return () => {
      root.style.scrollSnapType = prev
    }
  }, [reduce])

  const goTo = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(REEL.length - 1, idx))
    const el = sceneRefs.current[clamped]
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }, [reduce])

  // Start or stop the reel playing itself. Pressing play from the final scene
  // rewinds to the top so "play" always means "watch the whole thing".
  const togglePlay = useCallback(() => {
    if (!playing && active >= total - 1) goTo(0)
    setPlaying((p) => !p)
  }, [playing, active, total, goTo])

  // Autoplay: while playing, dwell on the active scene for one beat, then
  // advance. Manual scrolling only moves `active`, which resets this timer, so
  // play quietly follows wherever you are rather than fighting you. The last
  // scene fills its beat and then the reel stops on its own.
  useEffect(() => {
    if (!playing) return
    const last = active >= total - 1
    const id = window.setTimeout(() => {
      if (last) setPlaying(false)
      else goTo(active + 1)
    }, DWELL)
    return () => window.clearTimeout(id)
  }, [playing, active, total, goTo])

  // Keyboard: step through scenes without touching the wheel. Ignored while the
  // focus is in a field so the site's other shortcuts still behave.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      switch (e.key) {
        case 'ArrowDown':
        case 'PageDown':
        case 'j':
          e.preventDefault()
          goTo(active + 1)
          break
        case 'ArrowUp':
        case 'PageUp':
        case 'k':
          e.preventDefault()
          goTo(active - 1)
          break
        case 'Home':
          e.preventDefault()
          goTo(0)
          break
        case 'End':
          e.preventDefault()
          goTo(REEL.length - 1)
          break
        case ' ':
        case 'Spacebar':
          // Space is the universal play/pause. Only when motion is allowed —
          // otherwise leave it to scroll the page as normal.
          if (reduce) break
          e.preventDefault()
          togglePlay()
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, goTo, reduce, togglePlay])

  return (
    <>
      <Seo
        title="The reel"
        description={`A hand-built showreel — ${numberToWord(total)} full-screen scenes, each a live motion component paired with how Arseniy Cherednichenko thinks about craft. Press play and it runs itself. Not a client pitch: a point of view.`}
      />

      {/* Autoplay progress: a thin lime line across the top that fills over the
          dwell of the active scene while the reel is playing itself, then resets
          as the next scene lands. Motion-only — never shown under reduced motion. */}
      {!reduce && (
        <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-40 h-0.5">
          <AnimatePresence>
            {playing && (
              <motion.div
                key={active}
                className="h-full w-full origin-left bg-[#DCF87C]"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  scaleX: { duration: DWELL / 1000, ease: 'linear' },
                  opacity: { duration: 0.3 },
                }}
              />
            )}
          </AnimatePresence>
        </div>
      )}

      {/* The play / pause control — what makes the reel an actual reel. It drives
          the same scroll a visitor would, dwelling on each scene then advancing,
          and stops itself at the end. Hidden under reduced motion, where the page
          stays a calm, scroll-at-your-own-pace sequence. */}
      {!reduce && (
        <div className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-6">
          <button
            type="button"
            onClick={togglePlay}
            aria-pressed={playing}
            aria-label={playing ? 'Pause the reel' : 'Play the reel from here'}
            className="group inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/60 py-2 pl-2 pr-4 text-sm font-medium text-white/80 backdrop-blur transition-colors hover:border-white/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#DCF87C] text-black transition-transform group-hover:scale-105">
              {playing ? <PauseIcon /> : <PlayIcon />}
            </span>
            <span>{playing ? 'Pause' : 'Play reel'}</span>
            <kbd className="hidden rounded border border-white/15 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-white/40 sm:inline">
              space
            </kbd>
          </button>
        </div>
      )}

      {/* Fixed progress rail (pointer + keyboard). Hidden on small screens where
          the corner counter carries the same information. */}
      <nav
        aria-label="Reel scenes"
        className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex"
      >
        {REEL.map((scene, i) => {
          const on = i === active
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Scene ${i + 1}: ${scene.eyebrow}`}
              aria-current={on ? 'true' : undefined}
              className="group relative flex items-center"
            >
              <span
                className={`block h-2 w-2 rounded-full transition-all duration-300 ${
                  on ? 'scale-125 bg-[#DCF87C]' : 'bg-white/25 group-hover:bg-white/60'
                }`}
              />
              <span
                className={`pointer-events-none absolute right-6 whitespace-nowrap rounded-full border border-white/10 bg-black/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.24em] backdrop-blur transition-opacity duration-200 ${
                  on ? 'text-[#DCF87C]' : 'text-white/70'
                } opacity-0 group-hover:opacity-100`}
              >
                {scene.eyebrow}
              </span>
            </button>
          )
        })}
      </nav>

      {/* Live scene counter, top-left, under the nav. */}
      <div className="pointer-events-none fixed left-5 top-24 z-30 hidden font-mono text-xs tracking-[0.3em] text-white/45 sm:block">
        <span className="text-[#DCF87C]">{String(active + 1).padStart(2, '0')}</span>
        <span className="text-white/25"> / {String(total).padStart(2, '0')}</span>
      </div>

      <div className="relative">
        {REEL.map((scene, i) => (
          <Scene
            key={scene.id}
            scene={scene}
            index={i}
            total={total}
            // Mount a backdrop only while its scene is on or beside the screen.
            live={Math.abs(i - active) <= 1}
            registerRef={(el) => {
              sceneRefs.current[i] = el
            }}
          />
        ))}

        {/* Closing hand-off: the reel ends by pointing back at the real work and
            the lab, so it leads somewhere instead of just stopping. */}
        <section className="relative flex min-h-[70svh] snap-start flex-col items-center justify-center overflow-hidden px-6 py-24 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.42em] text-[#DCF87C]">Fin</p>
          <h2 className="mx-auto mt-6 max-w-[18ch] font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
            <GradientText>That is the taste. Here is the work.</GradientText>
          </h2>
          <p className="mx-auto mt-6 max-w-[48ch] text-base leading-relaxed text-white/65">
            Every scene you just scrolled is a component that runs somewhere on this
            site. See where they live, or open the lab and pull them apart.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton
              onClick={() => navigate('/work')}
              className="rounded-full bg-[#DCF87C] px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-white"
            >
              See the work
            </MagneticButton>
            <MagneticButton
              onClick={() => navigate('/playground')}
              className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white/85 transition-colors hover:border-white/40 hover:text-white"
            >
              Open the playground
            </MagneticButton>
          </div>
        </section>
      </div>
    </>
  )
}
