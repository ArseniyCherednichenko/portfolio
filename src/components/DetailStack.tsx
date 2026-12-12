import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const EASE = [0.16, 1, 0.3, 1] as const

// DetailStack — "Considered is not one switch."
//
// The /taste page proves its thesis with a single binary flip: Plain on the
// left, Considered on the right. True, but it hides the real shape of the work —
// "considered" is never one decision, it is a *stack* of small ones, each cheap
// on its own and compounding into something that feels inevitable.
//
// So this instrument takes ONE surface — the humble primary button — and lets
// you build it up decision by decision. Every checkbox is a real, independent
// craft choice wired straight into the live button above: weight and shape, the
// accent fill, a hint of depth, the hover lift, the press, a keyboard focus
// ring, the easing curve. Tick them in any order and watch the care accrue;
// strip them back and watch where it leaks out. Nothing is scored or invented —
// the preview IS the sum of whatever is ticked, and each note names honestly
// what that one decision buys.
//
// The mechanic is deliberately NOT the page's segmented switch, nor the
// roving-tabindex pick-a-row / spectrum instruments used elsewhere on the site:
// it is multi-select composition (native checkboxes, keyboard-native), the
// opposite of an either/or. Single-accent — white at rest, lime only on the
// decisions currently in play. Reduced motion keeps every decision tickable but
// suppresses the hover/press animation of the live button.

type DecisionId = 'shape' | 'fill' | 'depth' | 'hover' | 'press' | 'focus' | 'ease'

type Decision = {
  id: DecisionId
  label: string
  note: string
}

// Ordered the way the care tends to arrive: structure first, then surface, then
// the moments you only feel with a cursor or a keyboard.
const DECISIONS: Decision[] = [
  {
    id: 'shape',
    label: 'Weight & shape',
    note: 'Semibold text, a full radius, room to breathe. A thin bordered box reads as a placeholder; this reads as an invitation.',
  },
  {
    id: 'fill',
    label: 'The accent fill',
    note: 'The one action worth taking wears the accent. Everything else on the screen is then free to stay quiet.',
  },
  {
    id: 'depth',
    label: 'A hint of depth',
    note: 'A soft, colour-matched shadow lifts the button a millimetre off the surface, so the eye lands on it before anything else.',
  },
  {
    id: 'hover',
    label: 'The hover lift',
    note: 'A two-pixel rise under the cursor answers the hover before the click. The button feels reachable, not painted on.',
  },
  {
    id: 'press',
    label: 'The press',
    note: 'A slight scale-down on press confirms the tap landed — the way a real key gives a little under a finger.',
  },
  {
    id: 'focus',
    label: 'A keyboard focus ring',
    note: 'A ring you can actually find when you tab to it. For anyone off the mouse, this is the line between usable and not.',
  },
  {
    id: 'ease',
    label: 'Considered easing',
    note: 'The lift and the press ride a hand-tuned curve, not a linear slide. The motion settles into place instead of stopping dead.',
  },
]

const ALL = DECISIONS.map((d) => d.id)

export function DetailStack() {
  const reduce = useReducedMotion()
  // Start fully considered — the honest default is the finished button; the
  // interest is in stripping it back to see each decision earn its place.
  const [on, setOn] = useState<Set<DecisionId>>(() => new Set(ALL))

  const has = (id: DecisionId) => on.has(id)
  const toggle = (id: DecisionId) =>
    setOn((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const count = on.size

  const verdict = useMemo(() => {
    if (count === 0) return 'This is the plain button — the honest thing anyone would ship.'
    if (count === ALL.length) return 'This is the considered button — every decision in play.'
    return `${count} of ${ALL.length} decisions in — and you can feel the ones still missing.`
  }, [count])

  // --- the live button, composed from whatever is ticked ---------------------
  const shape = has('shape')
  const cls = [
    'relative text-sm outline-none transition-shadow',
    shape ? 'rounded-full px-7 py-3 font-semibold' : 'rounded-sm border border-white/25 px-3.5 py-2 font-normal',
    has('fill') ? 'bg-[#DCF87C] text-black' : 'bg-transparent text-white/70',
    has('depth') ? 'shadow-[0_10px_30px_-12px_rgba(220,248,124,0.7)]' : 'shadow-none',
    has('focus')
      ? 'focus-visible:ring-2 focus-visible:ring-[#DCF87C]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]'
      : 'focus-visible:outline-none',
  ].join(' ')

  const animate = !reduce
  const whileHover = animate && has('hover') ? { y: -2 } : undefined
  const whileTap = animate && has('press') ? { scale: 0.97 } : undefined
  const transition = has('ease')
    ? { duration: 0.25, ease: EASE }
    : { duration: 0.25, ease: 'linear' as const }

  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02]">
      <div className="grid gap-px sm:grid-cols-[1fr_1.1fr] sm:bg-white/10">
        {/* STAGE — the live button, rebuilt on every tick. */}
        <div className="flex flex-col items-center justify-center gap-7 bg-[#0A0A0A] px-6 py-12 sm:py-0">
          <div className="flex min-h-[72px] items-center justify-center">
            <motion.button
              type="button"
              whileHover={whileHover}
              whileTap={whileTap}
              transition={transition}
              className={cls}
            >
              Get started
            </motion.button>
          </div>
          <div className="text-center">
            <p className="font-display text-2xl font-semibold tabular-nums tracking-tight text-white/90">
              <span className="text-[#DCF87C]">{count}</span>
              <span className="text-white/30"> / {ALL.length}</span>
            </p>
            <p className="mx-auto mt-2 max-w-[18rem] text-sm leading-relaxed text-white/50">{verdict}</p>
          </div>
          <div className="flex gap-2 text-xs">
            <button
              type="button"
              onClick={() => setOn(new Set(ALL))}
              disabled={count === ALL.length}
              className="rounded-full border border-white/15 px-3.5 py-1.5 font-semibold text-white/70 transition-colors enabled:hover:border-white/30 enabled:hover:text-white disabled:opacity-30"
            >
              Build it up
            </button>
            <button
              type="button"
              onClick={() => setOn(new Set())}
              disabled={count === 0}
              className="rounded-full border border-white/15 px-3.5 py-1.5 font-semibold text-white/70 transition-colors enabled:hover:border-white/30 enabled:hover:text-white disabled:opacity-30"
            >
              Strip it back
            </button>
          </div>
        </div>

        {/* THE DECISIONS — native checkboxes, keyboard-native, independent. */}
        <fieldset className="bg-[#0A0A0A] px-5 py-6 sm:px-7 sm:py-7">
          <legend className="sr-only">Craft decisions on the button</legend>
          <ul className="flex flex-col gap-1">
            {DECISIONS.map((d) => {
              const active = has(d.id)
              return (
                <li key={d.id}>
                  <label
                    className={`group flex cursor-pointer gap-3.5 rounded-2xl px-3.5 py-3 transition-colors ${
                      active ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <span className="relative mt-0.5 flex h-5 w-5 flex-none items-center justify-center">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggle(d.id)}
                        className="peer absolute inset-0 cursor-pointer appearance-none rounded-[6px] border border-white/25 bg-transparent outline-none transition-colors checked:border-[#DCF87C] checked:bg-[#DCF87C] focus-visible:ring-2 focus-visible:ring-[#DCF87C]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]"
                      />
                      <svg
                        viewBox="0 0 16 16"
                        aria-hidden
                        className="pointer-events-none relative h-3 w-3 text-black opacity-0 transition-opacity peer-checked:opacity-100"
                      >
                        <path
                          d="M3.5 8.5l3 3 6-7"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-sm font-semibold transition-colors ${
                          active ? 'text-[#DCF87C]' : 'text-white/80'
                        }`}
                      >
                        {d.label}
                      </span>
                      <span
                        className={`mt-1 block text-[13px] leading-relaxed transition-colors ${
                          active ? 'text-white/60' : 'text-white/40'
                        }`}
                      >
                        {d.note}
                      </span>
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>
      </div>
    </div>
  )
}
