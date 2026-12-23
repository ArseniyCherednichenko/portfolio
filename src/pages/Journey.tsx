import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SpotlightCard } from '../components/SpotlightCard'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { JourneyPath, type JourneyStep } from '../components/JourneyPath'
import { WanderingPath } from '../components/WanderingPath'
import { Seo } from '../components/Seo'
import { EMAIL } from '../data/contact'
import { COMPONENT_COUNT, PAGE_COUNT } from '../data/stats'

const EASE = [0.16, 1, 0.3, 1] as const

// The constants — not waypoints on the path but the threads that run its whole
// length, the same at the first step as the last. Where the path says how the
// work got here, these say what never changed along the way. Each one is a habit
// already lived out elsewhere on the site, so every card links to its own proof;
// together they make the page's point structurally: the through-line is a set of
// practices, not any one project. Nothing invented — these are the honest
// constants the rest of the site already demonstrates.
interface Thread {
  tag: string
  title: string
  body: string
  to: string
  toLabel: string
}

const THREADS: Thread[] = [
  {
    tag: 'Then and now',
    title: 'Learning is the method, not a phase',
    body: 'Every project is still chosen partly for the thing it will force me to learn. The playground is the clearest proof: a few hundred pieces built mostly to find out how, each one a small excuse to pick up something new.',
    to: '/playground',
    toLabel: 'Into the playground',
  },
  {
    tag: 'Always',
    title: 'Hold the whole stack',
    body: 'Interface, motion, the data model, the applied AI in the middle — I would rather keep all of it in one head than hand the seams to someone else. It is the oldest habit here and the one that keeps a product coherent.',
    to: '/range',
    toLabel: 'Explore the range',
  },
  {
    tag: 'The bar',
    title: 'How it feels is the work',
    body: 'Whether a thing works is the floor, not the goal. The part I actually care about is how it feels under the hand — the timing, the weight, the detail you only notice when it is missing. That bar has not moved.',
    to: '/craft',
    toLabel: 'See the craft',
  },
  {
    tag: 'In the open',
    title: 'Ship small, ship visibly',
    body: 'The process is meant to be as readable as the result. This site is open source and grows most days, one coherent commit at a time, so the way the work is made stays on show alongside the work itself.',
    to: '/changelog',
    toLabel: 'Read the build log',
  },
]

// The through-line, not a résumé. Every waypoint below is an established fact or
// an honest line about how the work actually gets made — nothing dated,
// nothing invented. Guided is one node among several by design: the page is
// about the person and the practice, not any single project.
const STEPS: JourneyStep[] = [
  {
    tag: 'Start',
    title: 'Learned by building',
    body: (
      <>
        There was never much of a plan, more a habit: pick something, try to
        build it, and find out what I did not know yet. Most of what I can do I
        picked up that way — in code, by making the thing and watching where it
        broke.
      </>
    ),
  },
  {
    tag: 'Range',
    title: 'Across the whole stack',
    body: (
      <>
        Frontend in React and TypeScript, native in SwiftUI, the backend and
        data model underneath, and applied AI woven through the middle. Holding
        every layer is what keeps the seams invisible and a product coherent.
      </>
    ),
    to: '/range',
    toLabel: 'Explore the range',
  },
  {
    tag: 'Guided',
    title: 'Co-founded a Socratic tutor',
    body: (
      <>
        Guided is an AI tutor that asks the questions a good teacher would
        instead of handing over the answer. I co-founded it and build across the
        stack. It matters to me, and it is still only one project, not the whole
        story.
      </>
    ),
    to: '/work/guided',
    toLabel: 'Read the case study',
  },
  {
    tag: 'Berlin',
    title: 'A desk, and the light outside it',
    body: (
      <>
        The work gets made from Berlin, a little most days. It is the most human
        part of the honest answer to where the work comes from: a person, a
        place, and a habit of shipping small and often.
      </>
    ),
    to: '/berlin',
    toLabel: 'See the city, live',
  },
  {
    tag: 'Student',
    title: 'Still learning, on purpose',
    body: (
      <>
        I am still a student, and I would keep the habit even if I were not. The
        day the learning stops is the day the work goes stale, so I treat every
        project as a reason to pick up one more thing I could not do before.
      </>
    ),
  },
  {
    tag: 'In the open',
    title: 'Shipping small, in public',
    body: (
      <>
        This site is open source and grows most days, one coherent improvement
        at a time. The commit history is part of the work — the process is meant
        to be as visible as the result.
      </>
    ),
    to: '/changelog',
    toLabel: 'Read the build log',
  },
]

// The /journey page — the arc of how the work gets made, drawn as a path you
// walk by scrolling. Deliberately de-centres any one project: it is the person
// and the practice, with Guided as a single waypoint among several.
export default function Journey() {
  const reduce = useReducedMotion()
  return (
    <>
      <Seo
        title="The way here"
        description="The through-line of how Arseniy Cherednichenko works and got to now — learning by building, across the whole stack, co-founding Guided, from a desk in Berlin, in the open. An honest path, no dates, no invented history."
      />

      {/* HERO */}
      <header className="mx-auto w-full max-w-4xl px-6 pt-36 sm:pt-44">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <Eyebrow>The way here</Eyebrow>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.05, ease: EASE }}
          className="mt-6 max-w-3xl font-display text-5xl font-bold leading-[1.04] tracking-tight sm:text-7xl"
        >
          A path, not a <GradientText>résumé</GradientText>.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.14, ease: EASE }}
          className="mt-7 max-w-xl text-lg leading-relaxed text-white/55"
        >
          Not a timeline of titles and dates, but the honest through-line: how
          the work actually gets made, and the few waypoints that shaped it.
          Scroll, and the path draws itself.
        </motion.p>
      </header>

      {/* THE PATH */}
      <section className="mx-auto w-full max-w-4xl px-6 py-20 sm:py-28">
        {/* The path draws itself with no visible section title by design, but its
            waypoint cards are <h3>, so without a level-2 heading here the outline
            would jump h1 -> h3 straight out of the hero. A screen-reader-only h2
            names the section for assistive tech without altering the visuals. */}
        <h2 className="sr-only">The path, step by step</h2>
        <JourneyPath steps={STEPS} />
      </section>

      {/* THE HONEST SHAPE — a gloss on the clean spine just drawn. The path reads
          as a tidy rise only looking back; in the moment it was detours, dead
          ends and restarts. WanderingPath says that structurally by morphing the
          one line between how it felt and how it reads now, sharing a pinned
          start and now. No data, no claim — a drawn metaphor for the long tail
          of rebuilds the rest of the site already shows. */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-20 pt-4">
        <Reveal>
          <Eyebrow>The honest shape</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-5 max-w-2xl font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
            The line looks clean. It <GradientText>wasn&rsquo;t.</GradientText>
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/55">
            Drawn from here the path reads as a steady rise. It never felt like
            one. Learning by building means doubling back, dead ends, and starting
            the same thing over until it holds &mdash; the straight line is only
            visible looking back. Same start, same now; pull the middle between
            the two readings.
          </p>
        </Reveal>
        <Reveal delay={0.14}>
          <WanderingPath className="mt-9" />
        </Reveal>
      </section>

      {/* THROUGH-LINES — the constants that run the whole length of the path.
          Where the waypoints above change, these do not: four habits the rest of
          the site already proves out, each linking to where it holds up. This is
          the structural de-centring — the story is a set of practices, not one
          product. */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-8">
        <Reveal>
          <Eyebrow>What runs the whole length</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-5 max-w-2xl font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
            The path changes. These <GradientText>do not.</GradientText>
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/55">
            A few threads hold from the first step to the latest, the same at the
            start as they are now. They are the real answer to how the work gets
            made — and none of them is a single project.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {THREADS.map((thread, i) => (
            <Reveal key={thread.title} delay={Math.min(i * 0.06, 0.24)}>
              <SpotlightCard className="h-full">
                <Link
                  to={thread.to}
                  data-cursor
                  className="group relative flex h-full flex-col p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DCF87C]/60 sm:p-7"
                >
                  {/* Lime edge that grows in on hover — the shared ledger tell the
                      Work, Writing and Collections cards all use. */}
                  <span
                    aria-hidden
                    className="absolute left-0 top-0 h-full w-[3px] origin-top scale-y-0 rounded-full bg-[#DCF87C] transition-transform duration-500 ease-out group-hover:scale-y-100"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]/80">
                      {thread.tag}
                    </span>
                    <span className="font-display text-sm tabular-nums text-white/15">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold leading-tight tracking-tight text-white transition-transform duration-500 ease-out group-hover:translate-x-1 sm:text-[1.35rem]">
                    {thread.title}
                  </h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-white/55">
                    {thread.body}
                  </p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-white/35 transition-colors group-hover:text-[#DCF87C]">
                    {thread.toLabel}
                    <span
                      aria-hidden
                      className={`transition-transform duration-300 ${reduce ? '' : 'group-hover:translate-x-1'}`}
                    >
                      &rarr;
                    </span>
                  </span>
                </Link>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* IN THE OPEN, IN NUMBERS — the "ship small, ship visibly" thread made
          tangible with the site's own live figures. Pulled straight from the
          single source in data/stats.ts, so the numbers can never drift from
          what the repo actually holds. It grounds the closing claim in something
          countable rather than a slogan. */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-20">
        <Reveal>
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02]">
            <div className="grid gap-px bg-white/[0.06] sm:grid-cols-3">
              {[
                { value: COMPONENT_COUNT, suffix: '+', label: 'components, built by hand' },
                { value: PAGE_COUNT, label: 'pages, each its own' },
                { value: 1, label: 'commit at a time, in public' },
              ].map((stat) => (
                <div key={stat.label} className="bg-[#0A0A0A] px-6 py-7 text-center sm:px-5">
                  <AnimatedCounter
                    value={stat.value}
                    suffix={stat.suffix}
                    className="font-display text-4xl font-bold leading-none text-[#DCF87C] sm:text-5xl"
                  />
                  <span className="mt-2.5 block text-sm leading-snug text-white/50">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-white/[0.06] px-6 py-5 text-center">
              <Link
                to="/changelog"
                className="text-sm font-medium text-white/50 underline-offset-4 transition-colors hover:text-[#DCF87C] hover:underline"
              >
                Watch it grow, commit by commit &rarr;
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* CLOSE */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-28">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 sm:p-12">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              That is the shape of it.
            </h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/60">
              A person who learns by building, works across the stack, and ships
              in the open from Berlin. If any of that is useful to you, the next
              step is easy.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href={`mailto:${EMAIL}`}
                className="rounded-full bg-[#DCF87C] px-6 py-3 text-sm font-semibold text-black transition hover:opacity-90"
              >
                Say hello
              </a>
              <Link
                to="/work"
                className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white/85 transition hover:border-[#DCF87C]/60 hover:text-white"
              >
                See the work
              </Link>
              <Link
                to="/now"
                className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white/85 transition hover:border-[#DCF87C]/60 hover:text-white"
              >
                What I am on now
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
