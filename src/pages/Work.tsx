import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { ContextMenu, type ContextMenuItem } from '../components/ContextMenu'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { Lamp } from '../components/Lamp'
import { MagneticButton } from '../components/MagneticButton'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { ProjectPoster } from '../components/ProjectPoster'
import { PixelTransition } from '../components/PixelTransition'
import { ProjectQuickLook } from '../components/ProjectQuickLook'
import { HoverIndex, type HoverIndexItem } from '../components/HoverIndex'
import { DisciplineLinks, type DisciplineLinkItem } from '../components/DisciplineLinks'
import { SpotlightCard } from '../components/SpotlightCard'
import { Seo } from '../components/Seo'
import { PROJECTS, CASE_STUDIES, type Project } from '../data/projects'
import { getDiscipline, DISCIPLINE_COUNT } from '../data/disciplines'
import { COMPONENT_COUNT } from '../data/stats'

const EASE = [0.16, 1, 0.3, 1] as const

// The work is one facet, not the whole story. This outward index points past
// the projects to the rest of the site — the person, the craft, the range —
// so no single project carries everything.
const ELSEWHERE: HoverIndexItem[] = [
  { label: 'About', to: '/about', meta: 'Who I am' },
  { label: 'Playground', to: '/playground', meta: 'Motion, hand-built' },
  { label: 'Toolkit', to: '/toolkit', meta: 'What I build with' },
  { label: 'On motion', to: '/craft', meta: 'How I think' },
  { label: 'Writing', to: '/writing', meta: 'Notes in the open' },
  { label: 'Now', to: '/now', meta: 'This week' },
]

// The three pillars of the output, so the page opens on the whole body of work
// rather than one product. Every figure is literally true of this repository —
// the real project count, the live hand-built component count, and the number
// of disciplines — read from the single sources, never set by hand, so none can
// drift. The point the three make together is the page's honest thesis: Guided
// is one part of the picture, not the frame.
interface Pillar {
  value: number
  suffix?: string
  label: string
  body: string
  to: string
  toLabel: string
  /** Anchor links scroll within the page; route links navigate. */
  anchor?: boolean
}

const PILLARS: Pillar[] = [
  {
    value: CASE_STUDIES.length,
    label: 'Shipped products',
    body: 'Guided and this site — real things in the world, each with a full case study below.',
    to: '#ledger',
    toLabel: 'The ledger',
    anchor: true,
  },
  {
    value: COMPONENT_COUNT,
    suffix: '+',
    label: 'Hand-built components',
    body: 'An open library of motion, grown in public most days. No template, nothing off a shelf.',
    to: '/playground',
    toLabel: 'Wander the playground',
  },
  {
    value: DISCIPLINE_COUNT,
    label: 'Disciplines, one craft',
    body: 'Frontend, native iOS, backend, applied AI, and motion — the range the work spans.',
    to: '/range',
    toLabel: 'See the range',
  },
]

// One pillar as a glowing surface: a big animated figure, an honest line, and a
// quiet way in. SpotlightCard supplies the cursor glow and already respects
// prefers-reduced-motion; the arrow slides on hover like the rest of the site.
function PillarCard({ pillar }: { pillar: Pillar }) {
  const inner = (
    <div className="flex h-full flex-col p-6 sm:p-7">
      <div className="flex items-end gap-2">
        <AnimatedCounter
          value={pillar.value}
          className="font-display text-4xl font-bold leading-none text-[#DCF87C] sm:text-5xl"
        />
        {pillar.suffix && (
          <span className="pb-1 font-display text-2xl font-bold leading-none text-[#DCF87C]/70">
            {pillar.suffix}
          </span>
        )}
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-white/90">
        {pillar.label}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-white/55">{pillar.body}</p>
      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#DCF87C]">
        {pillar.toLabel}
        <span
          aria-hidden
          className="translate-x-0 transition-transform duration-300 ease-out group-hover/pillar:translate-x-1"
        >
          -&gt;
        </span>
      </span>
    </div>
  )

  return (
    <SpotlightCard className="group/pillar h-full">
      {pillar.anchor ? (
        <a
          href={pillar.to}
          className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DCF87C]/60"
        >
          {inner}
        </a>
      ) : (
        <Link
          to={pillar.to}
          className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DCF87C]/60"
        >
          {inner}
        </Link>
      )}
    </SpotlightCard>
  )
}

// The reframe band: one honest sentence that holds Guided as a part rather than
// the whole, over the three pillars. It sits above the ledger on purpose, so the
// first thing the Work page says is that the work is bigger than any one product.
function BodyOfWork() {
  const reduce = useReducedMotion()
  return (
    <section className="mx-auto w-full max-w-4xl px-6 pb-4 pt-2">
      <Reveal>
        <div className="flex items-baseline justify-between gap-4">
          <Eyebrow>Not one product</Eyebrow>
          <span className="text-xs uppercase tracking-[0.22em] text-white/35">A body of work</span>
        </div>
      </Reveal>
      <Reveal delay={0.06}>
        {/* This statement is the section's real heading, so it carries the <h2>:
            the three pillar cards below use <h3>, and without a level-2 heading
            here the document outline would jump h1 -> h3 straight out of the hero. */}
        <h2 className="mt-4 max-w-2xl font-display text-xl font-medium leading-snug text-white/80 sm:text-2xl">
          Two products in the world, an open library of {COMPONENT_COUNT} hand-built pieces, and{' '}
          {DISCIPLINE_COUNT} disciplines underneath.{' '}
          <span className="text-white/55">Guided is one part of the picture, not the frame.</span>
        </h2>
      </Reveal>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {PILLARS.map((pillar, i) => (
          <motion.div
            key={pillar.label}
            initial={reduce ? false : { opacity: 0, y: 22 }}
            whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, ease: EASE, delay: Math.min(i * 0.08, 0.24) }}
          >
            <PillarCard pillar={pillar} />
          </motion.div>
        ))}
      </div>
    </section>
  )
}

// A row in the work ledger. Real projects offer two ways in — a quick-look
// modal (the poster and the "Quick look" pill) for a fast preview, and a link
// through to the full case study — so browsing stays light without hiding the
// depth. The placeholder is a calm, non-clickable "in progress" row.
function WorkRow({
  project,
  index,
  onQuickLook,
}: {
  project: Project
  index: number
  onQuickLook: (p: Project) => void
}) {
  const num = String(index + 1).padStart(2, '0')
  const navigate = useNavigate()

  if (project.soon) {
    return (
      <div className="group relative border-t border-white/10 py-8 sm:py-10">
        <div className="flex items-baseline gap-5 sm:gap-8">
          <span className="w-9 shrink-0 text-sm font-semibold tabular-nums text-white/20">{num}</span>
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white/35 sm:text-5xl">{project.title}</h2>
            <p className="mt-3 max-w-md text-sm text-white/30">{project.blurb}</p>
            <span className="mt-4 inline-block text-xs font-semibold uppercase tracking-[0.2em] text-white/25">
              In progress
            </span>
          </div>
        </div>
      </div>
    )
  }

  const caseUrl = `/work/${project.slug}`
  // Resolve the project's honest discipline ids to the shape DisciplineLinks
  // wants — so each ledger row fans out into the range (Work -> Range), the same
  // thread the detail page draws, proving no project is a single-discipline act.
  const disciplineItems: DisciplineLinkItem[] = (project.disciplines ?? [])
    .map((id) => getDiscipline(id)?.discipline)
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .map((d) => ({ id: d.id, tag: d.tag, accent: d.accent }))
  const menuItems: ContextMenuItem[] = [
    { kind: 'label', id: 'l', label: project.title },
    { id: 'quick', label: 'Quick look', shortcut: 'Q', onSelect: () => onQuickLook(project) },
    { id: 'case', label: 'Read the case study', shortcut: 'Enter', onSelect: () => navigate(caseUrl) },
    ...(project.href
      ? [{ id: 'live', label: 'Visit the live site', href: project.href, newTab: true } as ContextMenuItem]
      : []),
    { kind: 'separator', id: 's1' },
    {
      id: 'copy',
      label: 'Copy link to this work',
      onSelect: () => {
        try {
          void navigator.clipboard?.writeText(`${window.location.origin}${caseUrl}`)
        } catch {
          /* clipboard blocked — silent, best-effort */
        }
      },
    },
  ]

  return (
    <ContextMenu items={menuItems} label={`${project.title} actions`}>
    <div className="group relative border-t border-white/10 py-8 transition-colors hover:bg-white/[0.015] sm:py-10">
      {/* Lime edge that grows in on hover. */}
      <span
        aria-hidden
        className="absolute left-0 top-0 h-full w-[3px] origin-top scale-y-0 rounded-full bg-[#DCF87C] transition-transform duration-500 ease-out group-hover:scale-y-100"
      />
      <div className="flex items-start gap-5 sm:gap-8">
        <span className="w-9 shrink-0 pt-2 text-sm font-semibold tabular-nums text-white/30 transition-colors group-hover:text-[#DCF87C] sm:pt-4">
          {num}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className="font-display text-3xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
              <Link
                to={`/work/${project.slug}`}
                className="inline-block transition-transform duration-500 ease-out hover:text-white group-hover:translate-x-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                {project.title}
              </Link>
            </h2>
            <span className="shrink-0 text-sm tabular-nums text-white/35">{project.year}</span>
          </div>

          <p className="mt-3 max-w-xl leading-relaxed text-white/55">{project.blurb}</p>

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-3">
            {project.role && (
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/45">{project.role}</span>
            )}
            {project.role && project.stack.length > 0 && (
              <span aria-hidden className="hidden text-white/15 sm:inline">
                ·
              </span>
            )}
            <div className="flex flex-wrap gap-2">
              {project.stack.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-1 text-xs text-white/55"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          {disciplineItems.length > 0 && (
            <DisciplineLinks disciplines={disciplineItems} stagger={false} className="mt-5" />
          )}

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={() => onQuickLook(project)}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold text-white/80 transition-colors hover:border-[#DCF87C]/50 hover:bg-white/[0.04] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
              aria-label={`Quick look at ${project.title}`}
            >
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#DCF87C]" />
              Quick look
            </button>
            <Link
              to={`/work/${project.slug}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
            >
              Read the case study
              <span aria-hidden className="transition-transform duration-300 ease-out group-hover:translate-x-1">
                -&gt;
              </span>
            </Link>
          </div>
        </div>

        {/* Generative poster preview — click it for a quick look. Hover and the
            pixels dissolve to a lime card carrying a highlight; the same
            treatment on every real project, so no single one is framed as the
            whole story. */}
        <div className="hidden w-40 shrink-0 self-center md:block lg:w-52">
          <button
            type="button"
            onClick={() => onQuickLook(project)}
            aria-label={`Quick look at ${project.title}`}
            className="block w-full transition-transform duration-500 ease-out hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            <PixelTransition
              className="aspect-[4/3] w-full"
              front={<ProjectPoster project={project} className="h-full w-full" rounded="rounded-2xl" />}
              back={
                <div className="flex h-full w-full flex-col justify-between rounded-2xl bg-gradient-to-br from-[#DCF87C] to-[#c2e85a] p-4 text-black">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-black/60">
                    {project.year}
                  </span>
                  <p className="font-display text-sm font-bold leading-snug">
                    {project.highlights?.[0] ?? project.blurb}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold">
                    Quick look <span aria-hidden>-&gt;</span>
                  </span>
                </div>
              }
            />
          </button>
        </div>
      </div>
    </div>
    </ContextMenu>
  )
}

export default function Work() {
  const reduce = useReducedMotion()
  const [preview, setPreview] = useState<Project | null>(null)

  return (
    <>
      <Seo
        title="Work"
        description="Selected work from Arseniy Cherednichenko — a ledger of the products and case studies he has designed and shipped, each with a full write-up."
      />
      {/* INTRO */}
      <header className="mx-auto w-full max-w-4xl px-6 pb-12 pt-36 sm:pt-44">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <Eyebrow>Work</Eyebrow>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.05, ease: EASE }}
          className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl"
        >
          Things I have <GradientText>built.</GradientText>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
          className="mt-8 max-w-xl text-lg leading-relaxed text-white/60"
        >
          A small, honest set of products I have designed and shipped, plus this site itself — and, underneath them, an
          open library of craft the work is really made of. Each project has a full write-up of what it is and what I
          made.
        </motion.p>
      </header>

      {/* A BODY OF WORK — the reframe band that de-centres any one product */}
      <BodyOfWork />

      {/* LEDGER */}
      <section id="ledger" className="mx-auto w-full max-w-4xl px-6 pb-8 pt-8 scroll-mt-28">
        <ul className="mt-4">
          {PROJECTS.map((p, i) => (
            <motion.li
              key={p.slug}
              initial={reduce ? false : { opacity: 0, y: 28 }}
              whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.55, ease: EASE, delay: Math.min(i * 0.06, 0.24) }}
            >
              <WorkRow project={p} index={i} onQuickLook={setPreview} />
            </motion.li>
          ))}
        </ul>
        <div className="border-t border-white/10" />
        <p className="mt-4 text-xs text-white/30">
          Tip: right-click a project for quick actions.
        </p>
      </section>

      {/* THE REST OF THE SITE */}
      <section className="mx-auto w-full max-w-4xl px-6 pt-8 pb-4">
        <Reveal>
          <div className="flex items-baseline justify-between gap-4">
            <Eyebrow>Not just the work</Eyebrow>
            <span className="text-xs uppercase tracking-[0.22em] text-white/35">Explore</span>
          </div>
          <p className="mt-3 max-w-xl text-lg leading-relaxed text-white/60">
            These projects are one facet. The rest of the site is where the range, the craft, and the person live.
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <HoverIndex items={ELSEWHERE} className="mt-6" />
        </Reveal>
      </section>

      {/* CTA — a closing statement the overhead lamp switches on as you reach it */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-24 pt-10 text-center">
        <Lamp>
          <h2 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
            Have something
            <br />
            worth building?
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <MagneticButton
              href="mailto:ars7ars3@gmail.com"
              className="rounded-full bg-[#DCF87C] px-8 py-4 text-lg font-semibold text-black"
            >
              Get in touch
            </MagneticButton>
            <Link
              to="/about"
              className="rounded-full border border-white/15 px-8 py-4 text-lg font-semibold text-white transition-colors hover:bg-white/[0.06]"
            >
              About me
            </Link>
          </div>
        </Lamp>
      </section>

      <ProjectQuickLook project={preview} onClose={() => setPreview(null)} />
    </>
  )
}
