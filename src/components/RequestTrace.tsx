import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  STACK_LAYERS,
  STACK_TRACE,
  type StackLayer,
  type TraceHop,
  type TraceSurface,
} from '../data/stack'

const EASE = [0.16, 1, 0.3, 1] as const
// How long each hop holds when the trace is playing itself.
const STEP_MS = 1900

// The spine the trace runs through, surface-first. The native surface is drawn
// set apart because it branches off the shared backend rather than stacking on
// the web client — the same structural choice the cross-section above makes.
const SPINE_ORDER = ['interface', 'logic', 'api', 'data'] as const

function layerById(id: string): StackLayer {
  // Every TraceHop.layerId is authored from a real STACK_LAYERS id, so this is
  // total in practice; the fallback only keeps the types honest.
  return STACK_LAYERS.find((l) => l.id === id) ?? STACK_LAYERS[0]
}

// The small direction glyph on the active row: a chevron pointing the way the
// request is currently moving, or a ring at the turn where it reads the data.
function PhaseGlyph({ phase, accent }: { phase: TraceHop['phase']; accent: string }) {
  if (phase === 'turn') {
    return (
      <span
        aria-hidden
        className="inline-block h-2.5 w-2.5 rounded-full border-2"
        style={{ borderColor: accent }}
      />
    )
  }
  return (
    <svg
      aria-hidden
      viewBox="0 0 12 12"
      className="h-3 w-3"
      style={{ transform: phase === 'up' ? 'rotate(180deg)' : 'none' }}
    >
      <path d="M6 10 L1.5 4 L10.5 4 Z" fill={accent} />
    </svg>
  )
}

// One row of the spine diagram. The travelling marker (a shared-layout lime dot)
// settles into whichever row the current hop is on, so the request reads as a
// light moving down the stack and back rather than a set of static boxes.
function SpineRow({
  layer,
  active,
  dimmed,
  phase,
  marker,
  reduce,
}: {
  layer: StackLayer
  active: boolean
  dimmed: boolean
  phase: TraceHop['phase'] | null
  marker: boolean
  reduce: boolean | null
}) {
  return (
    <div
      className={`relative flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors duration-300 ${
        layer.branch ? 'sm:ml-8' : ''
      } ${
        active
          ? 'border-white/20 bg-white/[0.05]'
          : dimmed
            ? 'border-white/[0.06] bg-transparent opacity-40'
            : 'border-white/10 bg-white/[0.02]'
      }`}
    >
      {/* The branch elbow for the native surface — a short dashed tie back to the
          spine, matching the cross-section's own grammar. */}
      {layer.branch && (
        <span
          aria-hidden
          className="pointer-events-none absolute left-[-2rem] top-1/2 hidden h-px w-8 border-t border-dashed border-white/20 sm:block"
        />
      )}

      {/* The node, tinted in the layer's own accent; it lights when the request
          is standing on this layer. */}
      <span
        aria-hidden
        className="relative flex h-4 w-4 shrink-0 items-center justify-center"
      >
        <span
          className="h-2.5 w-2.5 rounded-full transition-transform duration-300"
          style={{
            backgroundColor: layer.accent,
            transform: active ? 'scale(1.15)' : 'scale(1)',
            boxShadow: active ? `0 0 0 4px ${layer.accent}22` : 'none',
          }}
        />
        {marker &&
          (reduce ? (
            <span
              aria-hidden
              className="absolute inset-0 rounded-full ring-2 ring-[#DCF87C]"
            />
          ) : (
            <motion.span
              layoutId="trace-marker"
              aria-hidden
              className="absolute inset-[-3px] rounded-full ring-2 ring-[#DCF87C]"
              transition={{ duration: 0.5, ease: EASE }}
            />
          ))}
      </span>

      <span
        className="font-display text-[0.72rem] font-semibold tabular-nums"
        style={{ color: active ? layer.accent : 'rgba(255,255,255,0.35)' }}
      >
        {layer.index}
      </span>
      <span
        className={`font-display text-sm font-semibold tracking-tight transition-colors sm:text-base ${
          active ? 'text-white' : 'text-white/55'
        }`}
      >
        {layer.name}
      </span>

      {active && phase && (
        <span className="ml-auto flex items-center gap-2 text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-white/45">
          <PhaseGlyph phase={phase} accent={layer.accent} />
          {phase === 'down' ? 'Request' : phase === 'up' ? 'Answer' : 'Reads'}
        </span>
      )}
    </div>
  )
}

export function RequestTrace() {
  const reduce = useReducedMotion()
  const baseId = useId()
  const [surfaceId, setSurfaceId] = useState<TraceSurface['id']>('web')
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)

  const surface = useMemo(
    () => STACK_TRACE.find((s) => s.id === surfaceId) ?? STACK_TRACE[0],
    [surfaceId],
  )
  const hops = surface.hops
  const hop = hops[step]
  const hopLayer = layerById(hop.layerId)
  const atEnd = step >= hops.length - 1

  // Which spine layers this surface's trace actually touches — the ones it does
  // not are dimmed, so the native surface visibly skips the web client.
  const touched = useMemo(() => new Set(hops.map((h) => h.layerId)), [hops])

  const goTo = useCallback((next: number, stop = true) => {
    if (stop) setPlaying(false)
    setStep(next)
  }, [])

  const selectSurface = useCallback((id: TraceSurface['id']) => {
    setSurfaceId(id)
    setStep(0)
    setPlaying(false)
  }, [])

  // The playhead: advance on an interval while playing, and stop cleanly at the
  // foot of the trip. Never runs under reduced motion — there, the trace is
  // driven entirely by the Step controls, so every state stays legible.
  useEffect(() => {
    if (!playing || reduce) return
    if (atEnd) {
      setPlaying(false)
      return
    }
    const t = window.setTimeout(() => setStep((s) => Math.min(s + 1, hops.length - 1)), STEP_MS)
    return () => window.clearTimeout(t)
  }, [playing, reduce, step, atEnd, hops.length])

  const togglePlay = useCallback(() => {
    if (atEnd) {
      setStep(0)
      setPlaying(true)
      return
    }
    setPlaying((p) => !p)
  }, [atEnd])

  const phaseWord =
    hop.phase === 'down' ? 'Descending' : hop.phase === 'up' ? 'Rising back' : 'At the foundation'
  // A cleaner movement clause for the spoken announcement, so it never reads
  // "at the foundation at the Data layer".
  const srMove =
    hop.phase === 'down' ? 'descending to' : hop.phase === 'up' ? 'rising back to' : 'reading'

  const captionId = `${baseId}-caption`

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8">
      {/* Surface toggle — the two doors onto one backend. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Choose the surface the request starts from"
          className="inline-flex rounded-full border border-white/10 bg-black/20 p-1"
        >
          {STACK_TRACE.map((s) => {
            const on = s.id === surfaceId
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSurface(s.id)}
                aria-pressed={on}
                className={`relative rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  on ? 'text-black' : 'text-white/55 hover:text-white/80'
                }`}
              >
                {on && (
                  <motion.span
                    layoutId={reduce ? undefined : `${baseId}-surface-pill`}
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-[#DCF87C]"
                    transition={{ duration: 0.35, ease: EASE }}
                  />
                )}
                <span className="relative">{s.name}</span>
              </button>
            )
          })}
        </div>
        <p className="text-sm leading-relaxed text-white/45">{surface.note}</p>
      </div>

      <div className="mt-7 grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] sm:gap-8">
        {/* THE SPINE — the four layers, with the native branch set apart. The
            travelling marker settles onto the layer the request is standing on. */}
        <div className="relative">
          <span
            aria-hidden
            className="pointer-events-none absolute left-[0.45rem] top-4 bottom-4 w-px bg-white/10"
          />
          <div className="relative flex flex-col gap-2.5 pl-0">
            {SPINE_ORDER.map((id) => {
              const layer = layerById(id)
              const isActive = touched.has(id) && hop.layerId === id
              return (
                <SpineRow
                  key={id}
                  layer={layer}
                  active={isActive}
                  dimmed={!touched.has(id)}
                  phase={isActive ? hop.phase : null}
                  marker={isActive}
                  reduce={reduce}
                />
              )
            })}
            {/* The native branch row, only when this surface uses it. */}
            {touched.has('native') && (
              <SpineRow
                layer={layerById('native')}
                active={hop.layerId === 'native'}
                dimmed={false}
                phase={hop.layerId === 'native' ? hop.phase : null}
                marker={hop.layerId === 'native'}
                reduce={reduce}
              />
            )}
          </div>
        </div>

        {/* THE CAPTION — the current hop, read in words. */}
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <span
              className="rounded-full border px-2.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em]"
              style={{ borderColor: `${hopLayer.accent}55`, color: hopLayer.accent }}
            >
              {hopLayer.name}
            </span>
            <span className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-white/35">
              {phaseWord}
            </span>
            <span className="ml-auto font-display text-xs tabular-nums text-white/40">
              {step + 1} / {hops.length}
            </span>
          </div>

          <div className="relative mt-4 min-h-[7.5rem]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${surfaceId}-${step}`}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: reduce ? 0.2 : 0.4, ease: EASE }}
              >
                <h3 className="font-display text-lg font-semibold leading-snug tracking-tight text-white sm:text-xl">
                  {hop.label}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-white/60">{hop.detail}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Progress pips — click any to jump to that hop. */}
          <div className="mt-5 flex items-center gap-1.5" aria-hidden>
            {hops.map((_h, i) => (
              <button
                key={i}
                type="button"
                tabIndex={-1}
                onClick={() => goTo(i)}
                className="group flex-1 py-1.5"
              >
                <span
                  className="block h-1 w-full rounded-full transition-colors"
                  style={{
                    backgroundColor:
                      i === step
                        ? '#DCF87C'
                        : i < step
                          ? 'rgba(220,248,124,0.3)'
                          : 'rgba(255,255,255,0.12)',
                  }}
                />
              </button>
            ))}
          </div>

          {/* Controls. */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => goTo(Math.max(step - 1, 0))}
              disabled={step === 0}
              aria-label="Previous hop"
              className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
            >
              Back
            </button>
            {!reduce && (
              <button
                type="button"
                onClick={togglePlay}
                className="rounded-full bg-[#DCF87C] px-5 py-2 text-sm font-semibold text-black transition-transform hover:-translate-y-0.5"
              >
                {playing ? 'Pause' : atEnd ? 'Replay' : 'Play'}
              </button>
            )}
            <button
              type="button"
              onClick={() => goTo(Math.min(step + 1, hops.length - 1))}
              disabled={atEnd}
              aria-label="Next hop"
              className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
            >
              Next
            </button>
            {(step !== 0 || playing) && (
              <button
                type="button"
                onClick={() => goTo(0)}
                className="ml-auto text-sm font-medium text-white/45 underline-offset-4 transition-colors hover:text-white/70 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Announce the current hop for assistive tech, without visual noise. */}
      <p className="sr-only" aria-live="polite" id={captionId}>
        Step {step + 1} of {hops.length}, {srMove} the {hopLayer.name} layer: {hop.label}.{' '}
        {hop.detail}
      </p>
    </div>
  )
}
