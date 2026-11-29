import { motion, useReducedMotion } from 'framer-motion'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import { GlassSurface } from '../components/GlassSurface'
import { useBerlinTime } from '../hooks/useBerlinTime'
import { ProjectQuickLook } from '../components/ProjectQuickLook'
import { ProjectShowcase } from '../components/ProjectShowcase'
import { Reveal } from '../components/Reveal'
import { GradientText } from '../components/GradientText'
import { SplitText } from '../components/SplitText'
import { BlurText } from '../components/BlurText'
import { LinkPreview } from '../components/LinkPreview'
import { RotatingWord } from '../components/RotatingWord'
import { SpotlightCard } from '../components/SpotlightCard'
import { Marquee } from '../components/Marquee'
import { HorizontalScroll, type HPanel } from '../components/HorizontalScroll'
import { ScrollStack, type ScrollStackCard } from '../components/ScrollStack'
import { CircularGallery, type GalleryItem } from '../components/CircularGallery'
import { TrueFocus } from '../components/TrueFocus'
import { SpotlightReveal } from '../components/SpotlightReveal'
import { ScrollVelocity } from '../components/ScrollVelocity'
import { CurvedLoop } from '../components/CurvedLoop'
import { FlowingMenu, type FlowingItem } from '../components/FlowingMenu'
import { MagneticButton } from '../components/MagneticButton'
import { HeroOrbit } from '../components/HeroOrbit'
import { CircularText } from '../components/CircularText'
import { MagnetLines } from '../components/MagnetLines'
import { ScrollCue } from '../components/ScrollCue'
import { Eyebrow } from '../components/Eyebrow'
import { SectionNav } from '../components/SectionNav'
import { Odometer } from '../components/Odometer'
import { AnimatedList, type AnimatedListItem } from '../components/AnimatedList'
import { Glance } from '../components/Glance'
import { useContact } from '../components/ContactDialog'
import { Seo } from '../components/Seo'
import { PROJECTS, SKILLS, type Project } from '../data/projects'
import { SITE_STATS } from '../data/stats'
import { LATEST_LOG } from '../data/latestLog'

// The live range showcase is a hand-built interactive carrying its five
// discipline demos, so it is code-split out of the eager landing chunk and only
// fetched when the Range section nears the viewport — first paint stays lean no
// matter how rich the demos get.
const RangeShowcase = lazy(() => import('../components/RangeShowcase'))

const EASE = [0.16, 1, 0.3, 1] as const

// A calm placeholder that holds the showcase's height while its chunk streams
// in, so the page never jumps as the demos arrive. Mirrors the real panel's
// rounded, bordered frame rather than a bare spinner.
function RangeShowcaseFallback() {
  return (
    <div
      aria-hidden
      className="h-[26rem] animate-pulse rounded-[2rem] border border-white/10 bg-white/[0.02]"
    />
  )
}

// Mounts its children only once scrolled near, so a heavy lazy chunk is deferred
// until it is about to be seen. Framer's onViewportEnter fires once (once: true),
// then the real component renders inside the Suspense boundary.
function DeferredRangeShowcase() {
  const [show, setShow] = useState(false)
  return (
    <motion.div
      onViewportEnter={() => setShow(true)}
      viewport={{ once: true, margin: '240px 0px' }}
    >
      {show ? (
        <Suspense fallback={<RangeShowcaseFallback />}>
          <RangeShowcase />
        </Suspense>
      ) : (
        <RangeShowcaseFallback />
      )}
    </motion.div>
  )
}

const SECTIONS = [
  { id: 'intro', label: 'Intro' },
  { id: 'about', label: 'About' },
  { id: 'range', label: 'Range' },
  { id: 'process', label: 'Process' },
  { id: 'ethos', label: 'Ethos' },
  { id: 'numbers', label: 'By the numbers' },
  { id: 'work', label: 'Work' },
  { id: 'playground', label: 'Playground' },
  { id: 'toolkit', label: 'Toolkit' },
  { id: 'explore', label: 'Explore' },
  { id: 'log', label: 'In the open' },
  { id: 'contact', label: 'Contact' },
]

// The latest entries from the real build log, as a compact feed. The site is
// open source and grows most days; surfacing the recent work keeps that honest
// and de-centres any one project. Each row is a glanceable headline plus one
// line of context, and links through to the full log. The title is clamped to a
// single line and the summary to two, so a row stays premium no matter how the
// source copy changes — the landing page can never sprawl into paragraphs.
const LOG_ITEMS: AnimatedListItem[] = LATEST_LOG.map((entry, i) => ({
  id: `log-${i}`,
  to: '/changelog',
  content: (
    <span className="block min-w-0">
      <span className="block truncate font-display text-lg font-medium tracking-tight text-white/85 sm:text-xl">
        {entry.title}
      </span>
      <span className="mt-1 block text-sm leading-snug text-white/45 line-clamp-2">
        {entry.summary}
      </span>
    </span>
  ),
  meta: (
    // Lime-tinted to match the KindChip on /changelog, so the teaser reads as
    // the same build log it opens into rather than a separate style.
    <span className="rounded-full border border-[#DCF87C]/25 bg-[#DCF87C]/[0.06] px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#DCF87C]/80">
      {entry.tag}
    </span>
  ),
}))

// The site is more than its home page. These rows foreground the breadth of
// what is here, so no single project carries the whole story.
const EXPLORE: FlowingItem[] = [
  { label: 'Work', to: '/work', hint: 'Case studies' },
  { label: 'About', to: '/about', hint: 'Who I am' },
  { label: 'The way here', to: '/journey', hint: 'The path, not a resume' },
  { label: 'From Berlin', to: '/berlin', hint: 'Where the work is made' },
  { label: 'Status', to: '/status', hint: 'The live state of things' },
  { label: 'Playground', to: '/playground', hint: 'Live motion' },
  { label: 'The arcade', to: '/arcade', hint: 'Games, by hand' },
  { label: 'Collections', to: '/collections', hint: 'Favourites, curated' },
  { label: 'Studio', to: '/studio', hint: 'Make a poster' },
  { label: 'On motion', to: '/craft', hint: 'Craft, playable' },
  { label: 'Writing', to: '/writing', hint: 'Notes, in progress' },
  { label: 'Toolkit', to: '/toolkit', hint: 'What I build with' },
  { label: 'Wander', to: '/wander', hint: 'A page, dealt at random' },
  { label: 'Contact', to: '/contact', hint: 'Say hello' },
]

// How I actually build — an honest process, not a single project. Frames the
// craft that carries across everything, de-centering any one piece of work.
const PROCESS: ScrollStackCard[] = [
  {
    tag: '01 · Understand',
    title: 'Start with the problem',
    body: 'Before a single screen, I get clear on what someone actually needs. Often the best interface is the one you find a way not to build.',
  },
  {
    tag: '02 · Shape',
    title: 'Prototype in the real thing',
    body: 'I sketch fast, and in code. Motion and feel are hard to judge on paper, so I get a rough version moving early and let it tell me what is wrong.',
  },
  {
    tag: '03 · Build',
    title: 'Own the whole stack',
    body: 'Frontend, backend, native, and the data underneath. Holding every layer keeps the seams invisible and the product coherent.',
  },
  {
    tag: '04 · Refine',
    title: 'Sweat the small moments',
    body: 'Then the slow part: the timing of a transition, the weight of a heading, the spacing between things. This is where the craft actually lives.',
  },
  {
    tag: '05 · Ship',
    title: 'Get it in front of people',
    body: 'Real products beat perfect plans. I ship, watch how it is used, and keep refining in the open, a little at a time.',
  },
]

// The breadth of what I actually build. Honest disciplines, not a single project.
const RANGE: HPanel[] = [
  {
    tag: 'Frontend',
    title: 'Interfaces that feel right',
    body: 'React and TypeScript, with motion that earns its place. The part people touch, and the part they feel.',
    to: '/range/frontend',
  },
  {
    tag: 'Native iOS',
    title: 'At home on the device',
    body: 'SwiftUI apps that behave like they belong, sharing one backend with the web so nothing drifts.',
    to: '/range/ios',
  },
  {
    tag: 'Backend and data',
    title: 'The part you never see',
    body: 'Supabase, auth, and the data model underneath, keeping web and native honest with each other.',
    to: '/range/backend',
  },
  {
    tag: 'Applied AI',
    title: 'Building with models, not around them',
    body: 'AI woven into real products. With Guided that means asking the right question instead of handing over the answer.',
    to: '/range/ai',
  },
  {
    tag: 'Motion and design',
    title: 'Craft in the small moments',
    body: 'The typography, the timing, the spacing between things. Hand-built, never templated, always reduced-motion aware.',
    to: '/range/motion',
  },
]

// A taste of the Playground, foregrounded on the home page so the site reads as
// a body of craft, not one project. Each card leads into a real category there.
const FEATURED: GalleryItem[] = [
  {
    tag: 'Type in motion',
    title: 'Text that assembles',
    body: 'Split-character reveals, decrypting glyphs, cursor-pressure display type. Headlines that arrive with intent.',
    to: '/playground#type',
    cta: 'See type',
  },
  {
    tag: 'Surfaces',
    title: 'Cards that respond',
    body: 'Spotlight glows, real 3D tilt, pixel dissolves. Surfaces that lean toward the cursor as you move.',
    to: '/playground#cards',
    cta: 'See surfaces',
  },
  {
    tag: 'Fields',
    title: 'Fields that follow',
    body: 'Gooey metaballs, a magnetic needle grid, a pointer heat-trail that ignites and cools in your wake.',
    to: '/playground#fields',
    cta: 'See fields',
  },
  {
    tag: 'Scroll',
    title: 'Tied to the scroll',
    body: 'Sticky stacking decks, a pinned section that travels sideways, word-by-word scroll reveals.',
    to: '/playground#scroll',
    cta: 'See scroll',
  },
  {
    tag: 'Controls',
    title: 'Controls with feel',
    body: 'Magnetic buttons, a liquid tab switcher, a magnifying macOS dock. Inputs worth reaching for.',
    to: '/playground#controls',
    cta: 'See controls',
  },
]

// A live glass chip anchored in the hero — refracts the orbit drifting behind
// it and shows the honest local time, so the page opens feeling present. lg-only
// so it never crowds the mobile hero; balances the scroll seal opposite it.
function HeroStatus() {
  const { time, awake } = useBerlinTime()
  const reduce = useReducedMotion()
  return (
    <GlassSurface radius={20} className="w-[15rem] p-4" tint="rgba(255,255,255,0.05)">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          {awake && !reduce && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#DCF87C] opacity-70" />
          )}
          <span
            className={`relative inline-flex h-2 w-2 rounded-full ${awake ? 'bg-[#DCF87C]' : 'bg-white/30'}`}
          />
        </span>
        <span className="text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-white/55">
          Berlin, local time
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-bold tabular-nums tracking-tight text-white">{time}</p>
      <p className="mt-0.5 text-xs text-white/45">{awake ? 'Around, probably building.' : 'Likely asleep.'}</p>
    </GlassSurface>
  )
}

export default function Home() {
  const [active, setActive] = useState<Project | null>(null)
  const { open: openContact } = useContact()
  const reduce = useReducedMotion()
  return (
    <>
      <Seo />
      <SectionNav sections={SECTIONS} />
      {/* HERO */}
      <header id="intro" className="relative mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center px-6">
        <HeroOrbit />
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mb-6 text-sm font-semibold uppercase tracking-[0.3em] text-white/50"
        >
          Berlin · builder · founder
        </motion.p>
        <h1 className="font-display text-6xl font-bold leading-[1.02] tracking-tight sm:text-8xl">
          <SplitText
            as="span"
            text="Arseniy"
            gradient
            trigger="mount"
            delay={0.15}
            className="block"
          />
          <SplitText
            as="span"
            text="Cherednichenko"
            trigger="mount"
            delay={0.36}
            className="block"
          />
        </h1>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
          className="mt-7 flex flex-wrap items-center gap-2 text-2xl text-white/70 sm:text-3xl"
        >
          <span>I build</span>
          <RotatingWord
            words={[
              'beautiful products.',
              'calm interfaces.',
              'native apps.',
              'motion systems.',
              'Socratic AI.',
              'things with craft.',
            ]}
          />
        </motion.div>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25, ease: EASE }}
          className="mt-6 max-w-xl text-lg leading-relaxed text-white/55"
        >
          A Berlin-based developer and designer. I work across React, TypeScript, and SwiftUI, with a lot of applied
          AI &mdash; and co-founded Guided, a Socratic AI tutor, along the way.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
          className="mt-10 flex flex-wrap gap-3"
        >
          <MagneticButton href="#work" className="rounded-full bg-[#DCF87C] px-7 py-3.5 font-semibold text-black">
            See my work
          </MagneticButton>
          <Link
            to="/playground"
            className="rounded-full border border-white/15 px-7 py-3.5 font-semibold text-white transition-colors hover:bg-white/[0.06]"
          >
            Playground
          </Link>
        </motion.div>
        {/* Below lg this is the only scroll affordance. At lg and up the glass
            status card (bottom-left) and the rotating "scroll to explore" seal
            (bottom-right) take over, so the plain cue is hidden there — it would
            otherwise sit underneath the status card and read as a duplicate. */}
        <ScrollCue className="lg:hidden" />
        {/* Live glass status — refracts the orbit behind it, lg-only. */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6, ease: EASE }}
          className="absolute bottom-10 left-6 hidden lg:block"
        >
          <HeroStatus />
        </motion.div>
        {/* Rotating seal — a premium scroll affordance, lg-only so it never
            crowds the mobile hero, links down to the first section. */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.6, ease: EASE }}
          className="pointer-events-none absolute bottom-10 right-8 hidden lg:block"
        >
          <div className="pointer-events-auto">
            <CircularText
              href="#about"
              label="Scroll to explore"
              text="SCROLL TO EXPLORE · SCROLL TO EXPLORE · "
              radius={54}
              spin={24}
            >
              <motion.span
                aria-hidden
                className="block text-2xl leading-none"
                animate={reduce ? undefined : { y: [0, 4, 0] }}
                transition={reduce ? undefined : { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                &darr;
              </motion.span>
            </CircularText>
          </div>
        </motion.div>
      </header>

      {/* ABOUT */}
      <section id="about" className="mx-auto w-full max-w-5xl px-6 py-24">
        <div className="mx-auto max-w-4xl">
          <Reveal>
            <Eyebrow id="about">About</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <p className="mt-6 font-display text-3xl font-medium leading-snug text-white/85 sm:text-4xl">
              I care about products that feel effortless. Real craft in the motion, the typography, and the small
              moments, the things people feel but cannot name.
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <Glance className="mt-12" />
        </Reveal>
        <div className="mx-auto max-w-4xl">
          <Reveal delay={0.14}>
            <Link
              to="/about"
              className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
            >
              More about me
              <span aria-hidden>-&gt;</span>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* RANGE */}
      <section id="range" className="py-24">
        <div className="mx-auto w-full max-w-4xl px-6">
          <Reveal>
            <Eyebrow id="range">Range</Eyebrow>
          </Reveal>
          <h2 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            <BlurText as="span" text="More than" />{' '}
            <BlurText as="span" text="one project." gradient delay={0.28} />
          </h2>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-white/55">
              <LinkPreview
                to="/work/guided"
                poster="guided"
                title="Guided"
                blurb="A Socratic AI tutor — one project, not the whole story."
              >
                Guided
              </LinkPreview>{' '}
              is what I am building, but it is not the whole of what I do. I work across the stack
              and{' '}
              <LinkPreview
                to="/range"
                glyph="Range"
                title="The range"
                blurb="Five disciplines, laid out and explorable."
              >
                across disciplines
              </LinkPreview>
              . Scroll, and the range moves past.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <TrueFocus
              words={['Frontend', 'iOS', 'Backend', 'Applied AI', 'Motion']}
              className="mt-9 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl"
            />
          </Reveal>
          <Reveal delay={0.2}>
            <Link
              to="/range"
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
            >
              Explore the range
              <span aria-hidden>-&gt;</span>
            </Link>
          </Reveal>
        </div>
        <HorizontalScroll panels={RANGE} className="mt-12" />

        {/* SHOW, DON'T TELL — the five disciplines as live demos, right here on
            the landing page. The horizontal band above names the range; this
            proves it, so a first-time visitor feels the breadth of the craft
            without taking the word 'range' on faith and without any one project
            carrying the whole story. */}
        <div className="mx-auto mt-16 w-full max-w-4xl px-6">
          <Reveal>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
              <p className="font-display text-xl font-semibold tracking-tight text-white/80 sm:text-2xl">
                Or see it, live.
              </p>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/35">
                Pick a discipline
              </span>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mt-3 max-w-md text-base leading-relaxed text-white/50">
              One honest, hand-built demonstration for each discipline. Switch between
              them &mdash; every one is real interface, and respects reduced motion.
            </p>
          </Reveal>
          <Reveal delay={0.12}>
            <div className="mt-8">
              <DeferredRangeShowcase />
            </div>
          </Reveal>
        </div>
      </section>

      {/* PROCESS */}
      <section id="process" className="mx-auto w-full max-w-4xl px-6 py-24">
        <div className="mb-10">
          <Reveal>
            <Eyebrow id="process">How I build</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
              A way of <GradientText>working.</GradientText>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-white/55">
              Whatever the project, the process is the same. Keep scrolling, and the steps stack up.
            </p>
          </Reveal>
        </div>
        <ScrollStack cards={PROCESS} />
      </section>

      {/* ETHOS — a statement you light up with the cursor */}
      <section id="ethos" className="relative isolate overflow-hidden py-32">
        <div className="mx-auto w-full max-w-4xl px-6">
          <Reveal>
            <Eyebrow id="ethos">Ethos</Eyebrow>
          </Reveal>
          <SpotlightReveal
            text="Good software should feel like someone cared. So I sweat the motion, the type, and the small moments no one notices, but everyone feels."
            highlight={['cared', 'motion', 'type', 'feels']}
            hint="Move your cursor across the words"
            className="mt-8 max-w-3xl font-display text-3xl font-semibold leading-[1.18] tracking-tight sm:text-5xl sm:leading-[1.16]"
          />
        </div>
      </section>

      {/* BY THE NUMBERS — the ethos, made concrete: proof it is made, not assembled */}
      <section id="numbers" className="mx-auto w-full max-w-4xl px-6 py-24">
        <div className="mb-10">
          <Reveal>
            <Eyebrow id="numbers">By the numbers</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Made <GradientText>by hand.</GradientText>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-white/55">
              No template underneath any of this. A few honest counts of what actually ships in the repo.
            </p>
          </Reveal>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SITE_STATS.map((stat, idx) => {
            // The figure and its colour are the same whether or not the tile
            // links somewhere; a stat that has a page proving it becomes a
            // doorway into that proof, so the number stops being a bare claim.
            const body = (
              <div className="flex h-full flex-col p-6">
                <Odometer
                  value={stat.value}
                  suffix={stat.suffix}
                  className="font-display text-5xl font-bold leading-none tracking-tight text-[#DCF87C]"
                />
                <h3 className="mt-4 text-sm font-semibold text-white/85">{stat.label}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/45">{stat.detail}</p>
                {stat.to && stat.toLabel && (
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.15em] text-white/35 transition-colors group-hover:text-[#DCF87C]">
                    {stat.toLabel}
                    <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">
                      -&gt;
                    </span>
                  </span>
                )}
              </div>
            )
            return (
              <Reveal key={stat.label} delay={idx * 0.06}>
                <SpotlightCard className="h-full">
                  {stat.to ? (
                    <Link
                      to={stat.to}
                      data-cursor
                      aria-label={`${stat.value}${stat.suffix ?? ''} ${stat.label} — ${stat.toLabel}`}
                      className="block h-full rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
                    >
                      {body}
                    </Link>
                  ) : (
                    body
                  )}
                </SpotlightCard>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* WORK */}
      <section id="work" className="mx-auto w-full max-w-4xl px-6 py-24">
        <Reveal>
          <div className="flex items-baseline justify-between gap-4">
            <Eyebrow id="work">Selected work</Eyebrow>
            <Link
              to="/work"
              className="text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
            >
              All work <span aria-hidden>-&gt;</span>
            </Link>
          </div>
        </Reveal>
        <ProjectShowcase projects={PROJECTS} onQuickLook={setActive} className="mt-10" />
      </section>

      {/* VELOCITY BAND */}
      <section aria-hidden className="relative py-20">
        <div className="pointer-events-none select-none">
          <ScrollVelocity
            rows={[
              { text: 'Craft · Motion · Typography · Detail · ', baseVelocity: 3, className: 'text-white/85' },
              {
                text: 'React · TypeScript · SwiftUI · AI · Berlin · ',
                baseVelocity: -3,
                className: 'text-transparent [-webkit-text-stroke:1px_rgba(220,248,124,0.45)]',
              },
            ]}
            className="space-y-2 text-6xl font-bold uppercase leading-none tracking-tight sm:text-8xl"
          />
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#0a0a0a] to-transparent sm:w-40" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#0a0a0a] to-transparent sm:w-40" />
      </section>

      {/* CURVED LOOP BAND — a phrase riding an arc, grab to scrub */}
      <section aria-hidden className="relative -mt-6 overflow-hidden py-4">
        <CurvedLoop
          text="Build it well · Then make it move ·"
          textClassName="fill-transparent font-display text-[70px] font-bold uppercase tracking-tight [stroke:rgba(220,248,124,0.5)] [stroke-width:1px]"
          curveAmount={300}
          direction="right"
        />
      </section>

      {/* PLAYGROUND — a coverflow taste of the live motion work */}
      <section id="playground" className="mx-auto w-full max-w-5xl overflow-hidden px-6 py-24">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <Reveal>
            <Eyebrow id="playground">Playground</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Motion, <GradientText>hand-built.</GradientText>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mx-auto mt-6 max-w-md text-lg leading-relaxed text-white/55">
              A shelf of live experiments. Drag to flip through, then open one.
              Every piece here is coded from scratch and respects reduced motion.
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <CircularGallery items={FEATURED} />
        </Reveal>
        <Reveal delay={0.16}>
          <div className="mt-12 text-center">
            <Link
              to="/playground"
              className="text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
            >
              Open the playground <span aria-hidden>-&gt;</span>
            </Link>
          </div>
        </Reveal>
      </section>

      {/* TOOLKIT */}
      <section id="toolkit" className="py-24">
        <div className="mx-auto mb-9 w-full max-w-4xl px-6">
          <Reveal>
            <div className="flex items-baseline justify-between gap-4">
              <Eyebrow id="toolkit">Toolkit</Eyebrow>
              <Link
                to="/toolkit"
                className="text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
              >
                Full toolkit <span aria-hidden>-&gt;</span>
              </Link>
            </div>
          </Reveal>
        </div>
        <Marquee>
          {SKILLS.map((s) => (
            <span key={s} className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-3 text-lg text-white/75">
              {s}
            </span>
          ))}
        </Marquee>
      </section>

      {/* EXPLORE */}
      <section id="explore" className="mx-auto w-full max-w-4xl px-6 py-24">
        <div className="mb-9">
          <Reveal>
            <Eyebrow id="explore">Explore</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
              There is more <GradientText>to see.</GradientText>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-white/55">
              The whole site, a row at a time. Pick a thread and follow it.
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <FlowingMenu items={EXPLORE} />
        </Reveal>
      </section>

      {/* IN THE OPEN — the latest from the build log */}
      <section id="log" className="mx-auto w-full max-w-4xl px-6 py-24">
        <div className="mb-9">
          <Reveal>
            <Eyebrow id="log">In the open</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
              The site grows <GradientText>most days.</GradientText>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-white/55">
              Open source, built in the open, one coherent improvement at a time. The most recent
              of them, newest first.
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <div className="-mx-2">
            <AnimatedList items={LOG_ITEMS} />
          </div>
        </Reveal>
        <Reveal delay={0.16}>
          <Link
            to="/changelog"
            className="mt-8 inline-flex items-center gap-2 px-2 text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
          >
            Read the full build log
            <span aria-hidden>-&gt;</span>
          </Link>
        </Reveal>
      </section>

      {/* CONTACT */}
      <section id="contact" className="relative isolate overflow-hidden py-32">
        {/* Live needle field: rotates to follow the cursor across the closing band. */}
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]">
          <MagnetLines />
        </div>
        <div className="mx-auto w-full max-w-4xl px-6 text-center">
          <Reveal>
            <h2 className="font-display text-5xl font-bold tracking-tight sm:text-7xl">
              Let us build
              <br />
              something good.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mt-10 flex justify-center">
              <MagneticButton
                href="mailto:ars7ars3@gmail.com"
                className="rounded-full bg-[#DCF87C] px-8 py-4 text-lg font-semibold text-black"
              >
                ars7ars3@gmail.com
              </MagneticButton>
            </div>
          </Reveal>
          <Reveal delay={0.18}>
            <button
              type="button"
              onClick={openContact}
              className="mt-6 text-sm font-medium text-white/45 underline-offset-4 transition-colors hover:text-[#DCF87C] hover:underline"
            >
              Other ways to reach me
            </button>
          </Reveal>
        </div>
      </section>

      <ProjectQuickLook project={active} onClose={() => setActive(null)} />
    </>
  )
}
