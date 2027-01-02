import { motion, useReducedMotion } from 'framer-motion'

const EASE = [0.16, 1, 0.3, 1] as const

export type EssaySection = {
  /** The stable anchor id already on the matching heading in the prose. */
  id: string
  /** The heading's full text — a prose sentence, shown verbatim. */
  text: string
}

// A journal-style "contents" block for a long essay: the piece's sub-headings,
// set out at the top as numbered deep-links so a reader can see its shape before
// reading and jump straight to a part of it. It is derived from the real heading
// blocks of the prose (no second copy of the titles, so it can never drift) and
// reuses the anchor ids those headings already carry — the same ids the per-
// heading copy-link hands out — so every row here and every shared section link
// point at the same place.
//
// This is deliberately an inline card, not another sticky side rail: essay
// sub-headings are full sentences, which read far better stacked in a column
// than squeezed into a margin rail, and the corner ReadingDial + the TracingBeam
// gutter already carry live reading progress. Honest about what it is: pure
// navigation over the piece's own structure, nothing invented.
//
// Reduced motion only drops the entrance and the smooth glide — the links still
// work, because they are direct navigation, not decoration.
export function EssayContents({ sections }: { sections: EssaySection[] }) {
  const reduce = useReducedMotion()
  if (sections.length < 3) return null

  const jump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id)
    if (!el) return // fall back to the native hash jump
    e.preventDefault()
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    try {
      window.history.replaceState(null, '', `#${id}`)
    } catch {
      /* replaceState can throw in sandboxed frames — the scroll still lands */
    }
  }

  return (
    <motion.nav
      aria-label="In this piece"
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.26, ease: EASE }}
      className="mt-12 rounded-2xl border border-white/10 bg-white/[0.02] p-6 sm:p-7"
    >
      <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/40">
        In this piece
      </span>
      <ol className="mt-5 space-y-1">
        {sections.map((s, i) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={(e) => jump(e, s.id)}
              className="group flex items-baseline gap-4 rounded-lg px-2 py-2 -mx-2 transition-colors hover:bg-white/[0.03] focus-visible:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/50"
            >
              <span className="shrink-0 text-sm font-semibold tabular-nums text-[#DCF87C]/60 transition-colors group-hover:text-[#DCF87C]">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-base leading-snug text-white/65 transition-colors group-hover:text-white/90">
                {s.text}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </motion.nav>
  )
}
