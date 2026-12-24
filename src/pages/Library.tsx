import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SpotlightCard } from '../components/SpotlightCard'
import { LetterGlitch } from '../components/LetterGlitch'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { Modal } from '../components/Modal'
import { FeaturedComponent } from '../components/FeaturedComponent'
import { useToast } from '../components/Toast'
import { Seo } from '../components/Seo'
import { LIBRARY, ALL_LIBRARY_ITEMS, type LibraryItem } from '../data/library'
import { COMPONENT_COUNT } from './Colophon'

const EASE = [0.16, 1, 0.3, 1] as const

// A flat entry pairs a component with the kind (group) it belongs to, so the
// quick-look modal can show its kind and page through the filtered set.
interface FlatEntry {
  item: LibraryItem
  kind: string
}

// A single component card. It carries the name, an honest one-liner, its scan
// tags, and — when the component is on show somewhere real — a badge for where.
// The whole card is one button that opens a quick-look modal, so every one of
// the components is explorable in place, not only the ones with a destination.
function ComponentCard({
  item,
  num,
  onOpen,
}: {
  item: LibraryItem
  num: number
  onOpen: () => void
}) {
  const label = String(num).padStart(2, '0')

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Quick look at ${item.name}`}
      className="group block h-full w-full rounded-3xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
    >
      <SpotlightCard className="flex h-full flex-col gap-3 p-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tabular-nums tracking-[0.2em] text-white/25">
            {label}
          </span>
          {item.where && (
            <span className="rounded-md border border-[#DCF87C]/20 bg-[#DCF87C]/[0.06] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#DCF87C]/70">
              {item.where}
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-2">
          <h3 className="font-display text-xl font-bold tracking-tight text-white">{item.name}</h3>
          <span
            aria-hidden
            className="translate-x-0 text-[#DCF87C] opacity-0 transition-all duration-300 ease-out group-hover:translate-x-1 group-hover:opacity-100"
          >
            &rarr;
          </span>
        </div>

        <p className="text-sm leading-relaxed text-white/55">{item.note}</p>

        <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/10 bg-white/[0.02] px-2 py-0.5 font-mono text-[10px] text-white/35"
            >
              {tag}
            </span>
          ))}
        </div>
      </SpotlightCard>
    </button>
  )
}

// The quick-look modal: a component's full card, one at a time, with clickable
// tags (they set the page filter), a link to where it is on show, and prev/next
// paging through whatever set is currently filtered in (arrow keys too).
function QuickLook({
  entry,
  num,
  index,
  total,
  onPrev,
  onNext,
  onTag,
  onClose,
}: {
  entry: FlatEntry
  num: number
  index: number
  total: number
  onPrev: () => void
  onNext: () => void
  onTag: (tag: string) => void
  onClose: () => void
}) {
  const { item, kind } = entry
  const label = String(num).padStart(2, '0')
  const { toast } = useToast()

  // Every quick look is a real, shareable address (/library?c=Name). The URL
  // already updates as you open and page through, but nothing told you so — this
  // hands the exact deep-link to the component on screen straight to the
  // clipboard. Distinct from the footer's Share, which copies the page URL.
  const copyDeepLink = () => {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}/library?c=${encodeURIComponent(item.name)}`
    navigator.clipboard
      ?.writeText(url)
      .then(() => toast(`Link to ${item.name} copied`, { tone: 'success' }))
      .catch(() => toast('Could not copy the link', { tone: 'error' }))
  }

  // Left/right arrows page through the filtered set while the modal is open.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        onNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        onPrev()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onNext, onPrev])

  return (
    <div className="pr-8">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs tabular-nums tracking-[0.2em] text-white/30">{label}</span>
        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white/45">
          {kind}
        </span>
        {item.where && (
          <span className="rounded-md border border-[#DCF87C]/20 bg-[#DCF87C]/[0.06] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#DCF87C]/70">
            {item.where}
          </span>
        )}
      </div>

      <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white">{item.name}</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-white/65">{item.note}</p>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {item.tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onTag(tag)}
            className="rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1 font-mono text-[11px] text-white/45 transition-colors hover:border-[#DCF87C]/40 hover:text-white/80"
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        {item.to && (
          <Link
            to={item.to}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#DCF87C] px-4 py-2 text-sm font-semibold text-black transition hover:brightness-105"
          >
            See it live on {item.where}
            <span aria-hidden>&rarr;</span>
          </Link>
        )}
        <button
          type="button"
          onClick={copyDeepLink}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-white/70 transition-colors hover:border-[#DCF87C]/40 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.5 1.5" />
            <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.5-1.5" />
          </svg>
          Copy link
        </button>
      </div>

      {/* Pager — move through the filtered set without leaving the modal. */}
      <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/60 transition-colors hover:border-white/25 hover:text-white"
        >
          <span aria-hidden>&larr;</span> Prev
        </button>
        <span className="font-mono text-xs tabular-nums text-white/30">
          {index + 1} / {total}
        </span>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/60 transition-colors hover:border-white/25 hover:text-white"
        >
          Next <span aria-hidden>&rarr;</span>
        </button>
      </div>
    </div>
  )
}

export default function Library() {
  const reduce = useReducedMotion()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<string | null>(null)

  // The open component lives in the URL (`?c=Name`), so a quick look is a real,
  // shareable address — /library?c=Aurora opens Aurora's card straight away, and
  // the Featured spotlight can deep-link into any of them. `replace` keeps paging
  // and tag-jumps from flooding the back button.
  const [searchParams, setSearchParams] = useSearchParams()
  const activeName = searchParams.get('c')
  const setActiveName = useCallback(
    (name: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (name) next.set('c', name)
          else next.delete('c')
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const q = query.trim().toLowerCase()

  // Stable card numbering by unfiltered order, so a card keeps its index no
  // matter what is filtered in or out.
  const numberOf = useMemo(() => {
    const map = new Map<string, number>()
    ALL_LIBRARY_ITEMS.forEach((it, i) => map.set(it.name, i + 1))
    return map
  }, [])

  const filtered = useMemo(() => {
    return LIBRARY.map((g) => ({
      ...g,
      items: g.items.filter((it) => {
        if (group && g.label !== group) return false
        if (!q) return true
        return `${it.name} ${it.note} ${it.tags.join(' ')} ${g.label}`.toLowerCase().includes(q)
      }),
    })).filter((g) => g.items.length > 0)
  }, [q, group])

  // The flat, in-order list the modal pages through — exactly what is on screen.
  const flat = useMemo<FlatEntry[]>(
    () => filtered.flatMap((g) => g.items.map((item) => ({ item, kind: g.label }))),
    [filtered],
  )

  const activeIndex = activeName ? flat.findIndex((f) => f.item.name === activeName) : -1

  // If the active component is filtered out from under the open modal — or the
  // URL names one that does not exist — drop it so the modal never opens empty.
  useEffect(() => {
    if (activeName && activeIndex === -1) setActiveName(null)
  }, [activeName, activeIndex, setActiveName])

  const closeModal = useCallback(() => setActiveName(null), [setActiveName])
  const step = useCallback(
    (dir: 1 | -1) => {
      if (flat.length === 0 || activeIndex === -1) return
      const next = (activeIndex + dir + flat.length) % flat.length
      setActiveName(flat[next].item.name)
    },
    [flat, activeIndex, setActiveName],
  )

  // Opening the day's featured pick clears any active filter first, so the
  // target is always present in the set the modal pages through (otherwise the
  // self-healing effect above would close it the moment it opened).
  const openFeatured = useCallback(
    (name: string) => {
      setQuery('')
      setGroup(null)
      setActiveName(name)
    },
    [setActiveName],
  )

  const hitCount = filtered.reduce((n, g) => n + g.items.length, 0)
  const cleared = !q && !group
  const activeEntry = activeIndex === -1 ? null : flat[activeIndex]

  return (
    <>
      <Seo
        title="The library"
        description="Every hand-built component on Arseniy Cherednichenko's site, catalogued and searchable. No template, no UI kit — the whole thing is made, not assembled."
      />

      {/* HEADER */}
      <header className="relative isolate overflow-hidden">
        {/* A field of glyphs — the site as a box of parts. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(120%_80%_at_78%_12%,#000_0%,transparent_66%)]"
        >
          <LetterGlitch fontSize={18} />
        </div>
        <div className="mx-auto w-full max-w-6xl px-6 pb-12 pt-36 sm:pt-44">
          <Reveal>
            <Eyebrow>The library</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-7xl">
              <GradientText>Built by hand, every one.</GradientText>
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/55">
              The site&rsquo;s whole argument is that it is made, not assembled. So here
              is the proof, laid out: every component in the repository, written here,
              nothing pulled off a shelf. Search it, filter by kind, or open any one for
              a closer look and a way through to where it is on show.
            </p>
          </Reveal>

          {/* STAT ROW */}
          <Reveal delay={0.15}>
            <dl className="mt-10 flex flex-wrap gap-x-12 gap-y-6">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.2em] text-white/35">
                  Components
                </dt>
                <dd className="mt-1 font-display text-3xl font-bold tabular-nums text-white">
                  <AnimatedCounter value={COMPONENT_COUNT} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.2em] text-white/35">
                  Kinds
                </dt>
                <dd className="mt-1 font-display text-3xl font-bold tabular-nums text-white">
                  <AnimatedCounter value={LIBRARY.length} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.2em] text-white/35">
                  Off the shelf
                </dt>
                <dd className="mt-1 font-display text-3xl font-bold tabular-nums text-[#DCF87C]">
                  <AnimatedCounter value={0} />
                </dd>
              </div>
            </dl>
          </Reveal>

          {/* FEATURED — one component lifted out and shown large, rotating daily.
              A face on the catalogue before the wall of cards, and a live demo of
              the deep-link: its button opens the same quick look as any card. */}
          <Reveal delay={0.18}>
            <div className="mt-12">
              <FeaturedComponent onOpen={openFeatured} />
            </div>
          </Reveal>

          {/* FILTER */}
          <Reveal delay={0.24}>
            <div className="mt-12 max-w-md">
              <label htmlFor="library-filter" className="sr-only">
                Filter the component library
              </label>
              <input
                id="library-filter"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter — try 'canvas', 'scroll', or 'pointer'"
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-full border border-white/10 bg-white/[0.03] px-5 py-3 text-sm text-white placeholder:text-white/30 transition-colors focus:border-[#DCF87C]/40 focus:outline-none"
              />
              <p aria-live="polite" className="mt-2 px-1 text-xs text-white/30">
                {cleared
                  ? `${ALL_LIBRARY_ITEMS.length} components across ${LIBRARY.length} kinds`
                  : `${hitCount} ${hitCount === 1 ? 'component' : 'components'} match`}
              </p>
            </div>
          </Reveal>

          {/* KIND CHIPS */}
          <Reveal delay={0.25}>
            <div className="mt-6 flex flex-wrap gap-2">
              <GroupChip label="All" active={group === null} onClick={() => setGroup(null)} />
              {LIBRARY.map((g) => (
                <GroupChip
                  key={g.label}
                  label={g.label}
                  count={g.items.length}
                  active={group === g.label}
                  onClick={() => setGroup(group === g.label ? null : g.label)}
                />
              ))}
            </div>
          </Reveal>
        </div>
      </header>

      {/* SECTIONS — a plain container, not a second <main>: the route-level
          <main> in Layout already provides the page's one main landmark, so a
          nested <main> here was invalid markup and a duplicate landmark. */}
      <div className="mx-auto w-full max-w-6xl px-6 pb-32">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] px-6 py-16 text-center">
            <p className="font-display text-2xl font-semibold text-white/70">Nothing here.</p>
            <p className="mt-2 text-sm text-white/40">
              No component matches that. Try a shorter word, or clear the filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setGroup(null)
              }}
              className="mt-6 rounded-full border border-white/15 px-5 py-2 text-sm text-white/70 transition-colors hover:border-[#DCF87C]/40 hover:text-white"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-16">
            {filtered.map((g) => (
              <section key={g.label} className="scroll-mt-28">
                <div className="mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-white/10 pb-4">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                    {g.label}
                  </h2>
                  <span className="font-mono text-xs text-white/30">
                    {g.items.length}
                    {!q && !group ? '' : ' shown'}
                  </span>
                  <p className="w-full text-sm text-white/40 sm:w-auto">{g.intro}</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((item, i) => (
                    <motion.div
                      key={item.name}
                      initial={reduce ? false : { opacity: 0, y: 14 }}
                      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={{ duration: 0.4, ease: EASE, delay: reduce ? 0 : Math.min(i, 6) * 0.04 }}
                    >
                      <ComponentCard
                        item={item}
                        num={numberOf.get(item.name) ?? 0}
                        onOpen={() => setActiveName(item.name)}
                      />
                    </motion.div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* CLOSING */}
        <div className="mt-24 rounded-3xl border border-white/10 bg-white/[0.02] px-8 py-12 text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            <GradientText>See them move.</GradientText>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-white/55">
            A catalogue only goes so far. Most of these are alive and pokeable in the
            Playground, and the Colophon explains how the whole thing is put together.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/playground"
              className="rounded-full bg-[#DCF87C] px-6 py-3 text-sm font-semibold text-black transition hover:brightness-105"
            >
              Open the Playground
            </Link>
            <Link
              to="/colophon"
              className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white/80 transition hover:border-[#DCF87C]/40 hover:text-white"
            >
              How it is built
            </Link>
          </div>
        </div>
      </div>

      {/* QUICK-LOOK MODAL */}
      <Modal
        open={activeEntry !== null}
        onClose={closeModal}
        label={activeEntry ? `${activeEntry.item.name} — component detail` : 'Component detail'}
      >
        {activeEntry && (
          <QuickLook
            entry={activeEntry}
            num={numberOf.get(activeEntry.item.name) ?? 0}
            index={activeIndex}
            total={flat.length}
            onPrev={() => step(-1)}
            onNext={() => step(1)}
            onTag={(t) => {
              setGroup(null)
              setQuery(t)
              // The filter change re-derives the flat set; keep the modal on the
              // tapped component if it survives, otherwise the effect closes it.
              setActiveName(activeEntry.item.name)
            }}
            onClose={closeModal}
          />
        )}
      </Modal>
    </>
  )
}

// A kind filter chip. Lime when active; shows the group's item count so the
// breadth reads at a glance.
function GroupChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string
  count?: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
        (active
          ? 'border-[#DCF87C]/50 bg-[#DCF87C]/[0.12] text-[#DCF87C]'
          : 'border-white/10 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white/80')
      }
    >
      {label}
      {typeof count === 'number' && (
        <span className="ml-1.5 font-mono text-[10px] text-white/30">{count}</span>
      )}
    </button>
  )
}
