import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SplitText } from '../components/SplitText'
import { MagneticButton } from '../components/MagneticButton'
import { Aurora } from '../components/Aurora'
import { useContact } from '../components/ContactDialog'
import { RequestTrace } from '../components/RequestTrace'
import { Seo } from '../components/Seo'
import { STACK_LAYERS, STACK_LAYER_COUNT, type StackLayer } from '../data/stack'

const EASE = [0.16, 1, 0.3, 1] as const

// The travelling pulse on the spine: a soft light that falls from the surface
// down to the data and rises back, the way a request and its answer actually
// move through the stack. It is the one piece of ambient motion the diagram
// carries, so it reads as a live system rather than a static diagram. Held
// still under reduced motion — the rail stays, the travel stops.
function SpinePulse({ reduce }: { reduce: boolean | null }) {
  if (reduce) {
    return (
      <span
        aria-hidden
        className="pointer-events-none absolute left-[-1px] top-0 h-full w-[3px] rounded-full bg-gradient-to-b from-[#DCF87C]/40 via-white/10 to-[#8CC2FF]/40"
      />
    )
  }
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute left-[-6px] h-16 w-[13px] rounded-full bg-[#DCF87C] blur-[7px]"
      initial={{ top: '-4rem', opacity: 0 }}
      animate={{
        top: ['-4rem', '100%'],
        opacity: [0, 0.9, 0.9, 0],
      }}
      transition={{
        duration: 3.4,
        times: [0, 0.1, 0.85, 1],
        ease: 'easeInOut',
        repeat: Infinity,
        repeatDelay: 1.1,
      }}
    />
  )
}

// One stratum of the cross-section. The whole slab is the control: pressing it
// selects the layer and expands its detail inline. A node sits on the spine to
// its left; the native layer is set apart with a dashed branch so the "second
// surface on the shared backend" reads structurally, not just in the copy.
function LayerSlab({
  layer,
  active,
  onSelect,
  reduce,
}: {
  layer: StackLayer
  active: boolean
  onSelect: () => void
  reduce: boolean | null
}) {
  const panelId = `stack-${layer.id}-detail`
  return (
    <div id={`layer-${layer.id}`} className={`relative scroll-mt-28 ${layer.branch ? 'sm:pl-10' : ''}`}>
      {/* The branch elbow for the native surface — a short dashed line from the
          spine, marking it as a sibling of the stack rather than another floor. */}
      {layer.branch && (
        <span
          aria-hidden
          className="pointer-events-none absolute left-[-0.5px] top-9 hidden h-px w-10 border-t border-dashed border-white/20 sm:block"
        />
      )}

      {/* The node on the spine, tinted in the layer's own accent. */}
      <span
        aria-hidden
        className="absolute left-[-5px] top-7 z-10 h-[11px] w-[11px] rounded-full border-2 border-[#0A0A0A] transition-transform duration-300"
        style={{
          backgroundColor: layer.accent,
          boxShadow: active ? `0 0 0 4px ${layer.accent}22` : 'none',
          transform: active ? 'scale(1.25)' : 'scale(1)',
        }}
      />

      <button
        type="button"
        onClick={onSelect}
        aria-expanded={active}
        aria-controls={panelId}
        className={`group ml-6 flex w-[calc(100%-1.5rem)] flex-col rounded-2xl border px-5 py-5 text-left transition-colors sm:px-7 sm:py-6 ${
          active
            ? 'border-white/20 bg-white/[0.05]'
            : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.035]'
        }`}
      >
        <div className="flex items-center gap-4">
          <span
            className="font-display text-sm font-semibold tabular-nums"
            style={{ color: active ? layer.accent : 'rgba(255,255,255,0.35)' }}
          >
            {layer.index}
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {layer.name}
            </h3>
          </div>
          <span
            className="ml-auto shrink-0 rounded-full border px-2.5 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] transition-colors"
            style={{
              borderColor: active ? `${layer.accent}55` : 'rgba(255,255,255,0.12)',
              color: active ? layer.accent : 'rgba(255,255,255,0.4)',
            }}
          >
            {layer.tag}
          </span>
        </div>

        <p className="mt-3 text-base leading-relaxed text-white/60">{layer.lede}</p>

        {/* The tech that lives here — always visible, so the slab reads as a
            real layer even collapsed. */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {layer.tech.map((t) => (
            <span
              key={t}
              className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[0.72rem] font-medium text-white/55"
            >
              {t}
            </span>
          ))}
        </div>

        {/* The detail — the honest account and the "what I do here" list — only
            when the layer is selected. Height animates so the stack breathes
            open; reduced motion swaps it in without the slide. */}
        <AnimatePresence initial={false}>
          {active && (
            <motion.div
              id={panelId}
              key="detail"
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: reduce ? 0.2 : 0.45, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="mt-5 border-t border-white/10 pt-5">
                <p className="max-w-2xl text-sm leading-relaxed text-white/55">{layer.body}</p>
                <p className="mt-5 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-white/35">
                  What I do here
                </p>
                <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {layer.does.map((d) => (
                    <li key={d} className="flex items-start gap-2.5 text-sm text-white/70">
                      <span
                        aria-hidden
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: layer.accent }}
                      />
                      {d}
                    </li>
                  ))}
                </ul>
                {layer.evidence && (
                  <Link
                    to={layer.evidence.to}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold transition-opacity hover:opacity-80"
                    style={{ color: layer.accent }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {layer.evidence.label}
                    <span aria-hidden>-&gt;</span>
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </button>
    </div>
  )
}

export default function Stack() {
  const reduce = useReducedMotion()
  const { open: openContact } = useContact()
  // Open on the surface — the part a visitor already knows — and let them dig
  // down from there. One layer open at a time keeps the cross-section legible.
  const [active, setActive] = useState<string>(STACK_LAYERS[0].id)

  return (
    <>
      <Seo
        title="The stack"
        description="One product, held end to end — a cross-section from the interface a person touches down to the data it rests on, and across to the native app that shares the same backend. The systems view of the range."
      />

      {/* HERO */}
      <header className="relative isolate overflow-hidden px-6 pb-10 pt-36 sm:pt-44">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-55 [mask-image:radial-gradient(ellipse_at_50%_24%,black,transparent_72%)]"
        >
          <Aurora />
        </div>
        <div className="mx-auto w-full max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <Eyebrow>Stack</Eyebrow>
          </motion.div>
          <h1 className="mt-6 font-display text-5xl font-bold leading-[1.04] tracking-tight sm:text-7xl">
            <SplitText as="span" text="Held end" trigger="mount" delay={0.1} className="block" />
            <SplitText as="span" text="to end." gradient trigger="mount" delay={0.3} className="block" />
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: EASE }}
            className="mt-7 max-w-xl text-lg leading-relaxed text-white/60"
          >
            The range page names the disciplines; this is the systems view of the same thing — one
            product seen in cross-section, from the surface you touch to the data underneath, and the
            native app that shares its foundation. When the same hands shape every layer, the seams
            between them stay invisible. Press a layer to open it.
          </motion.p>
        </div>
      </header>

      {/* THE CROSS-SECTION */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-8">
        {/* An sr-only h2 names the cross-section so the five layer cards (h3)
            no longer skip straight from the page h1 to h3 — the hero prose
            introduces it visually, so no visible heading is needed. */}
        <h2 className="sr-only">The cross-section, layer by layer</h2>
        <Reveal>
          <div className="relative">
            {/* The spine the layers hang from — a quiet vertical rail with a
                light that travels down it and back. */}
            <span
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 h-full w-px bg-white/10"
            />
            <SpinePulse reduce={reduce} />

            <div className="flex flex-col gap-3 pl-0">
              {STACK_LAYERS.map((layer) => (
                <LayerSlab
                  key={layer.id}
                  layer={layer}
                  active={active === layer.id}
                  onSelect={() => setActive(layer.id)}
                  reduce={reduce}
                />
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* THE TRACE — the still anatomy above, now with the blood moving. One
          read request followed hop by hop from the surface to the data and back,
          with the web and native surfaces sharing the same contract and data. */}
      <section className="mx-auto w-full max-w-4xl px-6 py-16">
        <Reveal>
          <div className="mb-7 flex flex-col gap-3">
            <Eyebrow>The trace</Eyebrow>
            <h2 className="font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
              Follow one request <GradientText>end to end.</GradientText>
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-white/55">
              The cross-section is the still anatomy. This is the same stack with the blood moving:
              a single read request, down through each layer to the data, turning once at the
              foundation, and the answer rising back up the spine. Switch the surface to see the
              one thing this page keeps claiming — the web and the phone differ only at the top; the
              contract and the data they share are the very same hops.
            </p>
          </div>
          <RequestTrace />
        </Reveal>
      </section>

      {/* THE ONE-LINE THESIS, STATED PLAINLY */}
      <section className="mx-auto w-full max-w-4xl px-6 py-16">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-10 text-center sm:p-14">
            <p className="font-display text-2xl font-semibold leading-snug tracking-tight text-white/85 sm:text-3xl">
              <span className="text-[#DCF87C]">{STACK_LAYER_COUNT}</span> layers, held by{' '}
              <span className="text-[#DCF87C]">one</span> <GradientText>pair of hands.</GradientText>
            </p>
            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-white/55">
              Owning the whole stack is not a résumé line — it is what keeps a product coherent.
              Nothing drifts between the web and the phone, no boundary becomes an excuse, because the
              same person shaped both ends and the layer that joins them.
            </p>
          </div>
        </Reveal>
      </section>

      {/* CLOSING — tie it back to the disciplines and the one product that proves
          it, without letting that product become the whole story. */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-32">
        <Reveal>
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
              The same craft, <GradientText>five ways.</GradientText>
            </h2>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/range"
                className="rounded-full bg-[#DCF87C] px-7 py-3.5 font-semibold text-black transition-transform hover:-translate-y-0.5"
              >
                The disciplines
              </Link>
              <Link
                to="/toolkit"
                className="rounded-full border border-white/15 px-7 py-3.5 font-semibold text-white transition-colors hover:bg-white/[0.06]"
              >
                The toolkit
              </Link>
              <MagneticButton
                onClick={openContact}
                className="rounded-full border border-white/15 px-7 py-3.5 font-semibold text-white transition-colors hover:bg-white/[0.06]"
              >
                Work with me
              </MagneticButton>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
