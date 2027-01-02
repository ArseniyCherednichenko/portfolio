import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SpotlightCard } from '../components/SpotlightCard'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { DonutChart } from '../components/DonutChart'
import { AreaChart, type AreaDatum } from '../components/AreaChart'
import { BarChart } from '../components/BarChart'
import { RadarChart } from '../components/RadarChart'
import { Gauge } from '../components/Gauge'
import { Waffle } from '../components/Waffle'
import { Heatmap, type HeatmapRow } from '../components/Heatmap'
import { Contour } from '../components/Contour'
import { Seo } from '../components/Seo'
import { COMPONENT_COUNT, PAGE_COUNT } from '../data/stats'
import { LIBRARY, ALL_LIBRARY_ITEMS } from '../data/library'
import { CONTENTS } from '../data/contents'
import { CHAPTERS, KIND_META, KIND_ORDER, type EntryKind } from '../data/changelog'

// A single count derived from the site's own data. Nothing here is typed by
// hand — every figure is read off the same files the rest of the site runs on,
// so the page can never drift from the truth it describes.
interface Datum {
  label: string
  value: number
  /** Optional route the row links to, so a bar is also a way in. */
  to?: string
}

export default function Numbers() {
  const reduce = useReducedMotion()

  // Components grouped by the kind of thing they are, largest family first.
  const byCategory = useMemo<Datum[]>(
    () =>
      LIBRARY.map((g) => ({ label: g.label, value: g.items.length })).sort(
        (a, b) => b.value - a.value,
      ),
    [],
  )

  // Pages grouped by the section of the site they belong to.
  const bySection = useMemo<Datum[]>(
    () => CONTENTS.map((s) => ({ label: s.label, value: s.entries.length })),
    [],
  )

  // How much of the build log is each kind of work.
  const byKind = useMemo<Datum[]>(() => {
    const tally = new Map<EntryKind, number>()
    for (const chapter of CHAPTERS) {
      for (const item of chapter.items) {
        tally.set(item.kind, (tally.get(item.kind) ?? 0) + 1)
      }
    }
    return KIND_ORDER.map((k) => ({ label: KIND_META[k].label, value: tally.get(k) ?? 0 })).filter(
      (d) => d.value > 0,
    )
  }, [])

  // The site's growth as a curve: cumulative components shipped, read chapter by
  // chapter from the changelog in chronological order (it is stored newest-first,
  // so reverse it). Each point carries the running total of component-kind entries
  // up to and including that chapter — the honest shape of the making over time.
  const growth = useMemo<AreaDatum[]>(() => {
    let running = 0
    return [...CHAPTERS]
      .reverse()
      .map((chapter) => {
        running += chapter.items.filter((it) => it.kind === 'component').length
        return { label: chapter.marker, value: running }
      })
  }, [])

  // The build as a two-dimensional field: what kind of work went into each
  // chapter of the changelog. Chapters run oldest-first across the columns
  // (stored newest-first, so reverse); the rows are the kinds of work, and each
  // cell is how many entries of that kind landed in that chapter. Read straight
  // off the same CHAPTERS the changelog renders, so it can never drift.
  const chapterOrder = useMemo(() => [...CHAPTERS].reverse(), [])
  const buildColumns = useMemo(() => chapterOrder.map((c) => c.marker), [chapterOrder])
  const buildRows = useMemo<HeatmapRow[]>(
    () =>
      KIND_ORDER.map((kind) => ({
        label: KIND_META[kind].label,
        values: chapterOrder.map(
          (chapter) => chapter.items.filter((it) => it.kind === kind).length,
        ),
      })),
    [chapterOrder],
  )

  // The share of components that are actually on show somewhere reachable.
  const onShow = useMemo(() => {
    const shown = ALL_LIBRARY_ITEMS.filter((i) => i.to).length
    const homes = new Set(ALL_LIBRARY_ITEMS.map((i) => i.to).filter(Boolean)).size
    return { shown, homes, total: ALL_LIBRARY_ITEMS.length }
  }, [])
  const onShowPct = onShow.total > 0 ? Math.round((onShow.shown / onShow.total) * 100) : 0

  const headline: { value: number; suffix?: string; label: string; detail: string }[] = [
    { value: COMPONENT_COUNT, label: 'Components', detail: 'Hand-built React components in the repo.' },
    { value: PAGE_COUNT, label: 'Pages', detail: 'Distinct, deep-linkable routes.' },
    { value: LIBRARY.length, label: 'Categories', detail: 'Families the components sort into.' },
    { value: 0, label: 'Templates', detail: 'No UI kit, no starter, no theme bought in.' },
  ]

  return (
    <div className="w-full pb-28">
      <Seo
        title="By the numbers"
        description="The whole site, counted — every figure read live from the repo's own data files. No estimates, no UI kit, made by hand."
      />

      {/* HEADER — a topographic field under the title, so a page about measuring
          reads as a survey of its own terrain. Radially masked for legibility. */}
      <header className="relative isolate overflow-hidden px-6 pt-32 pb-16 sm:pt-36">
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-[0.5] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]">
          <Contour className="h-full w-full" count={7} levels={12} />
        </div>
        <div className="mx-auto w-full max-w-4xl">
          <Reveal>
            <Eyebrow>Measured</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="mt-5 font-display text-5xl font-bold leading-[1.03] tracking-tight sm:text-7xl">
              The site, <GradientText>in numbers.</GradientText>
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-7 max-w-2xl text-lg leading-relaxed text-white/60">
              No estimates. Every figure on this page is counted live from the repo's own data
              files, the same ones the rest of the site runs on, so the page can never drift from
              what is actually here. It is the honest shape of a thing made by hand.
            </p>
          </Reveal>
        </div>
      </header>

      {/* HEADLINE COUNTS */}
      <section className="mx-auto w-full max-w-4xl px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {headline.map((s, idx) => (
            <Reveal key={s.label} delay={idx * 0.06}>
              <SpotlightCard className="h-full">
                <div className="flex h-full flex-col p-6">
                  <AnimatedCounter
                    value={s.value}
                    className="font-display text-5xl font-bold leading-none tracking-tight text-[#DCF87C]"
                  />
                  <h2 className="mt-4 text-sm font-semibold text-white/85">{s.label}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/45">{s.detail}</p>
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* EVERY COMPONENT, ONE SQUARE — the count made literal before it is
          abstracted. This tiles COMPONENT_COUNT actual squares (the same live
          figure the headline reads, never a typed-in number), one per
          component, grouped and tinted by family, so the number reads as a pile
          of real things you could sit and count, not an estimate. It is the
          bridge from the raw figure to the charts that abstract it. */}
      <section id="counted-out" className="mx-auto mt-28 w-full max-w-4xl px-6">
        <Reveal>
          <Eyebrow id="counted-out">Counted out</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Every component, one square.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/50">
            No rounding, no estimate. Each square below is exactly one hand-built component, tiled by
            the family it belongs to and shaded so the largest family reads brightest. The charts
            after this abstract the same library into proportions and curves; this is it counted out,
            square by square. Hover a family to lift it out of the field.
          </p>
        </Reveal>
        <Reveal delay={0.14}>
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-10">
            <Waffle
              segments={byCategory}
              unit="components"
              caption="One square per hand-built component in the repo, grouped by family and read live from the library."
              ariaLabel={
                `A waffle chart of ${COMPONENT_COUNT} hand-built components, one square each, ` +
                `grouped by family: ` +
                byCategory.map((d) => `${d.label}, ${d.value}`).join('; ') +
                '.'
              }
            />
          </div>
        </Reveal>
      </section>

      {/* COMPONENTS BY CATEGORY — the centrepiece breakdown, drawn as the site's
          first chart: an animated donut whose legend doubles as the readout. */}
      <section id="the-library" className="mx-auto mt-28 w-full max-w-4xl px-6">
        <Reveal>
          <Eyebrow id="the-library">The library</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Components, by kind.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/50">
            Every hand-built component sorts into one family. This is the spread — where the making
            has gone deepest, and where there is still room to grow. Hover a slice to read it.
          </p>
        </Reveal>
        <Reveal delay={0.14}>
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.02] p-8 sm:p-10">
            <DonutChart data={byCategory} unit="components" centerLabel="components, total" />
          </div>
        </Reveal>
      </section>

      {/* THE BUILD, OVER TIME — the second chart. Where the donut holds a single
          instant, this shows one number moving: the component library growing
          chapter over chapter, drawn as an area curve that wipes itself in. */}
      <section id="over-time" className="mx-auto mt-28 w-full max-w-4xl px-6">
        <Reveal>
          <Eyebrow id="over-time">Over time</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            The build, chapter by chapter.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/50">
            The same library, seen as a curve instead of a spread: the running total of hand-built
            components at the close of each chapter of the changelog. It only ever climbs. Hover a
            point to read where it stood.
          </p>
        </Reveal>
        <Reveal delay={0.14}>
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-10">
            <AreaChart data={growth} unit="components" ariaLabel={
              `The cumulative count of hand-built components at the end of each changelog chapter, ` +
              `climbing from ${growth[0]?.value ?? 0} in chapter ${growth[0]?.label ?? '01'} to ` +
              `${growth[growth.length - 1]?.value ?? 0} in chapter ${growth[growth.length - 1]?.label ?? 'now'}.`
            } />
          </div>
        </Reveal>
      </section>

      {/* PAGES BY SECTION — the fourth chart. Where the bar chart compares
          heights along one baseline, this spokes the six sections of the index
          out from a shared centre and joins them into one silhouette, so the
          site's shape as a publication — where it runs deep, where it is spare —
          reads at a glance. Its subject is the breadth of the whole site, not any
          one project. */}
      <section id="the-map" className="mx-auto mt-28 w-full max-w-4xl px-6">
        <Reveal>
          <Eyebrow id="the-map">The map</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            The shape of the site.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/50">
            The site reads as a small publication with range, not a single-project landing. Spoked
            out from the centre, these are its six sections and how many pages sit inside each — the
            same grouping the index uses. The silhouette is the site's own shape. Hover a point to
            read it.
          </p>
        </Reveal>
        <Reveal delay={0.14}>
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-10">
            <RadarChart
              data={bySection}
              unit="pages"
              ariaLabel={
                `Radar chart of the site's pages by section: ` +
                bySection.map((d) => `${d.label}, ${d.value}`).join('; ') +
                '.'
              }
            />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <Link
            to="/contents"
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
          >
            Open the full index
            <span aria-hidden>-&gt;</span>
          </Link>
        </Reveal>
      </section>

      {/* BUILD LOG BY KIND — the third chart. Where the section breakdown above
          lays its bars out flat to be read like a list, this stands the same
          shape of question up as columns, so the kinds of work can be compared
          by height at a glance. */}
      <section id="in-the-open" className="mx-auto mt-28 w-full max-w-4xl px-6">
        <Reveal>
          <Eyebrow id="in-the-open">In the open</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            The build log, by kind.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/50">
            Every entry in the changelog is tagged by the kind of work it was. Stood up as columns,
            this is what the site has actually been made of. Hover a column to read it.
          </p>
        </Reveal>
        <Reveal delay={0.14}>
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-10">
            <BarChart
              data={byKind}
              unit="entries"
              ariaLabel={
                `Changelog entries by kind of work: ` +
                byKind.map((d) => `${d.label}, ${d.value}`).join('; ') +
                '.'
              }
            />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <Link
            to="/changelog"
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
          >
            Read the changelog
            <span aria-hidden>-&gt;</span>
          </Link>
        </Reveal>
      </section>

      {/* THE BUILD, AS A FIELD — the seventh chart, and the first in two
          dimensions. The bar above stands the kinds of work up as heights; this
          crosses that same tally with *when*, so the texture of the build reads
          at a glance: which chapters were about new components, which were
          motion or polish passes, where the making changed shape over time. */}
      <section id="where-and-when" className="mx-auto mt-28 w-full max-w-4xl px-6">
        <Reveal>
          <Eyebrow id="where-and-when">Where and when</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            The build, as a field.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/50">
            The bar above asks only how much of each kind of work there has been. This asks the
            harder question the others cannot: how much of it, and <em>when</em>. Each cell is a kind
            of work crossed with a chapter of the changelog, tinted by how busy that crossing was.
            The texture is the story — where the building leaned into new components, where it turned
            to motion and polish. Hover a cell to light its row and column.
          </p>
        </Reveal>
        <Reveal delay={0.14}>
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-10">
            <Heatmap
              rows={buildRows}
              columns={buildColumns}
              unit="entries"
              caption="Every changelog entry, placed by the kind of work it was and the chapter it landed in — read live from the changelog."
              ariaLabel={
                `A heatmap of the changelog: kinds of work by chapter. ` +
                buildRows
                  .map(
                    (r) =>
                      `${r.label} — ` +
                      buildColumns.map((c, i) => `${c}, ${r.values[i]}`).join('; '),
                  )
                  .join('. ') +
                '.'
              }
            />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <Link
            to="/changelog"
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
          >
            Read the changelog
            <span aria-hidden>-&gt;</span>
          </Link>
        </Reveal>
      </section>

      {/* ON SHOW — a single honest proportion, given a dial. The Gauge reads the
          same shown/total ratio the sentence states, so the meter and the words
          can never disagree; both come off the library data live. */}
      <section id="on-show" className="mx-auto mt-28 w-full max-w-4xl px-6">
        <Reveal>
          <SpotlightCard className="w-full">
            <div className="grid items-center gap-8 p-8 sm:p-10 lg:grid-cols-[auto_1fr] lg:gap-12">
              <div className="justify-self-center lg:justify-self-start">
                <Gauge
                  value={onShow.shown}
                  max={onShow.total}
                  format={() => `${onShowPct}`}
                  unit="%"
                  caption="components on show"
                  size={280}
                  ariaLabel={
                    `${onShow.shown} of ${onShow.total} hand-built components are on show ` +
                    `somewhere reachable — ${onShowPct} percent — across ${onShow.homes} pages.`
                  }
                />
              </div>
              <div>
                <Eyebrow id="on-show">On show</Eyebrow>
                <p className="mt-5 max-w-2xl font-display text-2xl font-medium leading-snug text-white/85 sm:text-3xl">
                  <span className="text-[#DCF87C]">
                    {reduce ? onShow.shown : <AnimatedCounter value={onShow.shown} />}
                  </span>{' '}
                  of {onShow.total} components are on show somewhere you can reach, spread across{' '}
                  <span className="text-[#DCF87C]">
                    {reduce ? onShow.homes : <AnimatedCounter value={onShow.homes} />}
                  </span>{' '}
                  different pages. The rest wait in the library, ready to be put to work.
                </p>
                <Link
                  to="/library"
                  className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#DCF87C] transition-opacity hover:opacity-80"
                >
                  Browse the library
                  <span aria-hidden>-&gt;</span>
                </Link>
              </div>
            </div>
          </SpotlightCard>
        </Reveal>
      </section>

      {/* CLOSING */}
      <section className="mx-auto mt-28 w-full max-w-4xl px-6">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-10 text-center sm:p-14">
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Made, not <GradientText>assembled.</GradientText>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/55">
              The numbers are only interesting because there is no template underneath them. Here is
              how it all fits together, and how it moves.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link
                to="/colophon"
                className="rounded-full bg-[#DCF87C] px-7 py-3.5 font-semibold text-black transition hover:brightness-105"
              >
                How it is built
              </Link>
              <Link
                to="/playground"
                className="rounded-full border border-white/15 px-7 py-3.5 font-semibold text-white transition-colors hover:bg-white/[0.06]"
              >
                See it in motion
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
