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
 * Each section is a row on a vertical spine: a numbered node sits on the line,
 * and the section's heading STICKS beside its body while that section is being
 * read, so the label the reader is under stays in view as the prose scrolls
 * past. An IntersectionObserver names the section currently in the reading band
 * (the one whose content crosses a narrow stripe near the top of the viewport),
 * and the spine fills to it: every section up to and including the active one
 * lights lime, the active node glows and its heading brightens, and the ones
 * still ahead stay a faint hairline. The fill is section-quantised and driven
 * by the observer, so it needs no pixel measurement of content height and stays
 * correct as the column reflows.
 *
 * This is deliberately NOT the TracingBeam (a continuous scrubbed gutter beam
 * threaded through the Craft notes) nor the SectionNav (a floating fixed
 * dot-rail): it is an inline, section-segmented spine with sticky headings, the
 * editorial long-form pattern, applied to every project's case study.
 *
 * Under reduced motion the spine renders fully drawn and lit, nodes don't pulse
 * and the heading glow is instant; the observer still names the active section
 * (that is information, not decoration) but nothing animates. The spine is
 * entirely aria-hidden — the content keeps its normal flow, heading levels and
 * focus order.
 */
export function CaseStudyNarrative({ sections, className }: CaseStudyNarrativeProps) {
  const reduce = useReducedMotion()
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const [active, setActive] = useState(0)

  useEffect(() => {
    const items = itemRefs.current.filter((el): el is HTMLLIElement => el !== null)
    if (items.length === 0 || typeof IntersectionObserver === 'undefined') return

    // A narrow reading stripe near the top third of the viewport. The section
    // whose body crosses it is the one being read; the topmost such section
    // wins when several overlap it at once.
    const visible = new Map<number, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = Number((entry.target as HTMLElement).dataset.index)
          if (entry.isIntersecting) visible.set(idx, entry.intersectionRatio)
          else visible.delete(idx)
        }
        if (visible.size > 0) {
          // Topmost section currently in the band.
          const next = Math.min(...visible.keys())
          setActive(next)
        }
        // If the band is momentarily empty (mid a tall section, or scrolled to
        // the very end), keep the last active section rather than resetting.
      },
      { rootMargin: '-28% 0px -62% 0px', threshold: [0, 1] },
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
            className="relative grid scroll-mt-28 grid-cols-[2.25rem_1fr] gap-x-4 pb-14 last:pb-0 sm:grid-cols-[2.75rem_1fr] sm:gap-x-6"
          >
            {/* Rail — the spine segment for this section plus its sticky node. */}
            <div className="relative" aria-hidden>
              {/* Line segment, spanning the full row height (padding included),
                  so consecutive segments touch into one continuous spine. The
                  active segment fades toward its tip to read as the growing
                  edge; read segments are solid lime, unread ones a hairline. */}
              <div className="absolute bottom-0 left-[9px] top-0 w-px sm:left-[11px]">
                <div className="absolute inset-0 bg-white/[0.08]" />
                <div
                  className={`absolute inset-0 origin-top transition-[opacity,background-color] duration-500 ${
                    read
                      ? 'bg-[#DCF87C]/60 opacity-100'
                      : isActive
                        ? 'bg-gradient-to-b from-[#DCF87C]/70 to-[#DCF87C]/5 opacity-100'
                        : 'opacity-0'
                  }`}
                />
              </div>
              {/* The node — sticks beside the heading while this section reads. */}
              <div className="sticky top-24 sm:top-28">
                <span className="relative flex h-[19px] w-[19px] items-center justify-center sm:h-[23px] sm:w-[23px]">
                  {isActive && !reduce && (
                    <motion.span
                      className="absolute inset-0 rounded-full bg-[#DCF87C]/25"
                      animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                  <span
                    className={`relative h-2.5 w-2.5 rounded-full border transition-colors duration-500 ${
                      lit
                        ? 'border-[#DCF87C] bg-[#DCF87C]'
                        : 'border-white/25 bg-[#0A0A0A]'
                    } ${isActive ? 'shadow-[0_0_12px_2px_rgba(220,248,124,0.5)]' : ''}`}
                  />
                </span>
              </div>
            </div>

            {/* Content — sticky heading over the body. */}
            <div className="min-w-0">
              <div className="sticky top-24 z-10 bg-[#0A0A0A]/80 pb-2 backdrop-blur-sm sm:top-28">
                <h2
                  className={`flex items-baseline gap-3 font-semibold uppercase tracking-[0.2em] transition-colors duration-500 ${
                    isActive ? 'text-white' : read ? 'text-white/55' : 'text-white/35'
                  }`}
                >
                  <span
                    className={`font-display text-xs tabular-nums not-italic tracking-normal transition-colors duration-500 ${
                      lit ? 'text-[#DCF87C]' : 'text-white/25'
                    }`}
                  >
                    {num}
                  </span>
                  <span className="text-sm">{section.heading}</span>
                </h2>
              </div>
              <motion.p
                initial={reduce ? false : { opacity: 0, y: 14 }}
                whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.5, ease: EASE }}
                className="mt-2 text-lg leading-relaxed text-white/75"
              >
                {section.body}
              </motion.p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
