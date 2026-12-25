import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

export interface NarrativeSection {
  /** Stable DOM id, so the contents rail can jump to this section. */
  id: string
  heading: string
  body: string
}

interface CaseStudyNarrativeProps {
  sections: NarrativeSection[]
  className?: string
}

const EASE = [0.16, 1, 0.3, 1] as const

/**
 * The long-form reading experience for a case study's narrative sections —
 * the quietest, longest-reading surface on the site, given a spine that tracks
 * where the reader is.
 *
 * On a wide screen each section is a row across a vertical spine: the heading
 * and its numbered node live in a sticky left column, so the label the reader
 * is under rides alongside the prose while the body scrolls past in the right
 * column (the two columns never overlap, unlike a single stacked column where
 * the body would scroll up behind a pinned heading). An IntersectionObserver
 * names the section currently in the reading band — the one whose row crosses a
 * narrow stripe near the top of the viewport — and the spine fills to it: every
 * section up to and including the active one lights lime, the active node glows
 * and its heading brightens, and the ones still ahead stay a faint hairline.
 * The fill is section-quantised and driven by the observer, so it needs no pixel
 * measurement of content height and stays correct as the column reflows. On a
 * narrow screen the spine is dropped for a clean stacked column, but the active
 * section is still named in colour.
 *
 * This is deliberately NOT the TracingBeam (a continuous scrubbed gutter beam
 * threaded through the Craft notes) nor the SectionNav (a floating fixed
 * dot-rail): it is an inline, section-segmented spine with sticky headings, the
 * editorial long-form pattern, applied to every project's case study.
 *
 * Under reduced motion the observer still names the active section (that is
 * information, not decoration) and the spine still fills to it, but every colour
 * and opacity change is instant rather than eased, nodes don't pulse and the
 * body appears without a rise — nothing moves on its own. The reduced-motion
 * source is framer's useReducedMotion, so this honours the site's Calm
 * preference as well as the OS setting, which a CSS motion-reduce variant would
 * miss. The spine is aria-hidden — the content keeps its normal flow, heading
 * levels and focus order.
 */
export function CaseStudyNarrative({ sections, className }: CaseStudyNarrativeProps) {
  const reduce = useReducedMotion()
  // State changes ride a soft transition for motion users, and snap instantly
  // under reduced motion (which includes the Calm preference, via framer).
  const tColors = reduce ? '' : 'transition-colors duration-500'
  const tOpacity = reduce ? '' : 'transition-opacity duration-500'
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const [active, setActive] = useState(0)

  useEffect(() => {
    const items = itemRefs.current.filter((el): el is HTMLLIElement => el !== null)
    if (items.length === 0 || typeof IntersectionObserver === 'undefined') return

    // A narrow reading stripe near the top third of the viewport. The row whose
    // content crosses it is the one being read; the topmost such row wins when
    // several overlap it at once.
    const visible = new Set<number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = Number((entry.target as HTMLElement).dataset.index)
          if (entry.isIntersecting) visible.add(idx)
          else visible.delete(idx)
        }
        if (visible.size > 0) setActive(Math.min(...visible))
        // If the band is momentarily empty (mid a tall section, or scrolled to
        // the very end), keep the last active section rather than resetting.
      },
      { rootMargin: '-28% 0px -62% 0px', threshold: 0 },
    )
    items.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [sections.length])

  return (
    <ol className={`relative ${className ?? ''}`}>
      {sections.map((section, i) => {
        const read = i < active
        const isActive = i === active
        const lit = read || isActive
        const num = String(i + 1).padStart(2, '0')
        return (
          <li
            key={section.id}
            id={section.id}
            data-index={i}
            ref={(el) => {
              itemRefs.current[i] = el
            }}
            className="relative scroll-mt-28 pb-14 last:pb-0 lg:grid lg:grid-cols-[11rem_1fr] lg:gap-x-10"
          >
            {/* Left column — the spine segment plus the sticky heading cluster.
                On a narrow screen this is just the heading row above the body. */}
            <div className="relative mb-4 lg:mb-0">
              {/* Spine segment (wide screens only), spanning the full row height
                  so consecutive segments touch into one continuous line. Read
                  segments are solid lime; the active one fades toward its tip as
                  the growing edge; those still ahead stay a hairline. */}
              <div aria-hidden className="pointer-events-none absolute bottom-0 left-[9px] top-0 hidden w-px lg:block">
                <div className="absolute inset-0 bg-white/[0.08]" />
                <div
                  className={`absolute inset-0 ${tOpacity} ${
                    read
                      ? 'bg-[#DCF87C]/60 opacity-100'
                      : isActive
                        ? 'bg-gradient-to-b from-[#DCF87C]/70 to-[#DCF87C]/5 opacity-100'
                        : 'opacity-0'
                  }`}
                />
              </div>

              {/* Sticky cluster — the node rides beside its heading as the
                  section is read, like a reading head on the spine. */}
              <div className="flex items-center gap-3 lg:sticky lg:top-28 lg:items-start">
                <span
                  aria-hidden
                  className="relative flex h-[19px] w-[19px] shrink-0 items-center justify-center lg:mt-px"
                >
                  {isActive && !reduce && (
                    <motion.span
                      className="absolute inset-0 rounded-full bg-[#DCF87C]/25"
                      animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                  <span
                    className={`relative h-2.5 w-2.5 rounded-full border ${tColors} ${
                      lit ? 'border-[#DCF87C] bg-[#DCF87C]' : 'border-white/25 bg-[#0A0A0A]'
                    } ${isActive ? 'shadow-[0_0_12px_2px_rgba(220,248,124,0.5)]' : ''}`}
                  />
                </span>
                <h2
                  className={`flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 font-semibold uppercase tracking-[0.18em] ${tColors} ${
                    isActive ? 'text-white' : read ? 'text-white/55' : 'text-white/35'
                  }`}
                >
                  <span
                    className={`font-display text-xs tabular-nums tracking-normal ${tColors} ${
                      lit ? 'text-[#DCF87C]' : 'text-white/25'
                    }`}
                  >
                    {num}
                  </span>
                  <span className="text-sm leading-snug">{section.heading}</span>
                </h2>
              </div>
            </div>

            {/* Right column — the body prose, which scrolls freely past the
                sticky heading beside it. */}
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 14 }}
              whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.5, ease: EASE }}
              className="text-lg leading-relaxed text-white/75"
            >
              {section.body}
            </motion.p>
          </li>
        )
      })}
    </ol>
  )
}
