import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { SectionNav, type SectionLink } from '../components/SectionNav'
import { Seo } from '../components/Seo'
import { useCopied } from '../lib/clipboard'

const EASE = [0.16, 1, 0.3, 1] as const
const LIME = '#DCF87C'

// The /states page — a tour of the interface states most work ships as an
// afterthought: the hover, the focus ring, the press, the wait, the empty, the
// error, the done. The thesis is a point of view about craft, not a product
// pitch: a control is designed when its default is drawn, and finished only when
// every one of its other states is too. Each specimen here is a live, hand-built
// thing you drive, and each carries the plain reason the small moment matters.
// It belongs to no single project — it is about the person's taste, and it
// de-centres any one piece of work by being about the fabric under all of them.

const SECTIONS: SectionLink[] = [
  { id: 'button', label: 'The button' },
  { id: 'field', label: 'The field' },
  { id: 'data', label: 'The data' },
  { id: 'toggle', label: 'The toggle' },
  { id: 'done', label: 'The done' },
]

// A small segmented toggle, shared by the specimens so every control on the page
// reads the same. Purely presentational — the parent owns the state. The lime
// pill travels between options with a shared layoutId, and it settles instantly
// under reduced motion.
function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  idBase,
}: {
  options: ReadonlyArray<{ value: T; label: string }>
  value: T
  onChange: (v: T) => void
  label: string
  idBase: string
}) {
  const reduce = useReducedMotion()
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1"
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className="relative rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
          >
            {active && (
              <motion.span
                layoutId={`seg-${idBase}`}
                className="absolute inset-0 rounded-full bg-[#DCF87C]"
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className={`relative z-10 ${active ? 'text-black' : 'text-white/60'}`}>{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Specimen 1 — the button, through all seven of its states           */
/* ------------------------------------------------------------------ */

type BtnState = 'rest' | 'hover' | 'focus' | 'press' | 'loading' | 'done' | 'disabled'

const BTN_STATES: ReadonlyArray<{ value: BtnState; label: string; note: string }> = [
  { value: 'rest', label: 'Rest', note: 'The one state everyone draws. Calm, legible, and quietly inviting a press.' },
  { value: 'hover', label: 'Hover', note: 'A small brightening that says the thing is reachable — a pointer-only promise, never the whole affordance.' },
  { value: 'focus', label: 'Focus', note: 'A real focus ring, not the one most sites delete. It is how a keyboard sees where it is; removing it breaks the control for anyone not using a mouse.' },
  { value: 'press', label: 'Pressed', note: 'A touch of scale on the way down. The button yields under the finger, so the press feels landed rather than guessed.' },
  { value: 'loading', label: 'Loading', note: 'The press is acknowledged before the work is done. The label holds its width so the layout never jumps, and the control is busy, not gone.' },
  { value: 'done', label: 'Done', note: 'The result, confirmed in place. A checkmark where the label was, so success is felt at the point of action and needs no banner elsewhere.' },
  { value: 'disabled', label: 'Disabled', note: 'Visibly unavailable and honestly so — dimmed, not hidden, and never a live-looking button that silently does nothing.' },
]

function Spinner({ reduce }: { reduce: boolean | null }) {
  return (
    <span className="relative inline-flex h-4 w-4" aria-hidden>
      <span className="absolute inset-0 rounded-full border-2 border-black/25" />
      <motion.span
        className="absolute inset-0 rounded-full border-2 border-transparent border-t-black"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={reduce ? undefined : { duration: 0.7, ease: 'linear', repeat: Infinity }}
      />
    </span>
  )
}

function ButtonSpecimen() {
  const reduce = useReducedMotion()
  const [state, setState] = useState<BtnState>('rest')
  const current = BTN_STATES.find((s) => s.value === state) ?? BTN_STATES[0]

  // The preview button is styled to *look* like the chosen state so the whole
  // vocabulary is visible at once, without having to catch each state in the act.
  const base =
    'inline-flex h-12 min-w-[9rem] items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold transition-all'
  const look: Record<BtnState, string> = {
    rest: 'bg-[#DCF87C] text-black',
    hover: 'bg-[#DCF87C] text-black brightness-110 shadow-[0_8px_30px_-8px_rgba(220,248,124,0.6)]',
    focus: 'bg-[#DCF87C] text-black ring-2 ring-offset-2 ring-offset-[#0A0A0A] ring-[#DCF87C]',
    press: 'bg-[#DCF87C] text-black scale-95 brightness-95',
    loading: 'bg-[#DCF87C] text-black cursor-progress',
    done: 'bg-[#DCF87C] text-black',
    disabled: 'bg-white/10 text-white/35 cursor-not-allowed',
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,22rem)] lg:items-center">
      <div className="flex min-h-[9rem] items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-8">
        <AnimatePresence mode="wait">
          <motion.span
            key={state}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: EASE }}
            className={`${base} ${look[state]}`}
          >
            {state === 'loading' ? (
              <>
                <Spinner reduce={reduce} />
                Saving
              </>
            ) : state === 'done' ? (
              <>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3} aria-hidden>
                  <motion.path
                    d="M5 13l4 4L19 7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={reduce ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.4, ease: EASE }}
                  />
                </svg>
                Saved
              </>
            ) : (
              'Save changes'
            )}
          </motion.span>
        </AnimatePresence>
      </div>

      <div>
        <Segmented
          idBase="btn"
          label="Button state"
          value={state}
          onChange={setState}
          options={BTN_STATES.map((s) => ({ value: s.value, label: s.label }))}
        />
        <AnimatePresence mode="wait">
          <motion.p
            key={state}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.25 }}
            className="mt-5 min-h-[4.5rem] text-[0.95rem] leading-relaxed text-white/60"
          >
            {current.note}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Specimen 2 — the field, which you actually drive                    */
/* ------------------------------------------------------------------ */

function emailLooksValid(v: string) {
  // Deliberately loose: a field has no business rejecting an address it cannot
  // be sure is wrong. This is the shape check — something, an @, something, a
  // dot, something — and nothing more.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
}

function FieldSpecimen() {
  const reduce = useReducedMotion()
  const id = useId()
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shakeKey, setShakeKey] = useState(0)

  const filled = value.length > 0
  const floated = focused || filled
  const valid = filled && emailLooksValid(value)

  function onBlur() {
    setFocused(false)
    if (filled && !emailLooksValid(value)) {
      setError('That does not look like an email yet.')
      setShakeKey((k) => k + 1)
    } else {
      setError(null)
    }
  }

  function onChange(next: string) {
    setValue(next)
    // Forgive live: the moment the value becomes valid, clear the error without
    // making the reader leave the field again to earn it back.
    if (error && emailLooksValid(next)) setError(null)
  }

  const borderColor = error ? 'border-red-400/70' : focused ? 'border-[#DCF87C]/70' : 'border-white/12'

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-center">
      <motion.div
        key={shakeKey}
        animate={error && !reduce ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}
        className="relative"
      >
        <div className={`relative rounded-xl border bg-white/[0.02] transition-colors ${borderColor}`}>
          <label
            htmlFor={id}
            className={`pointer-events-none absolute left-4 origin-left transition-all duration-200 ${
              floated
                ? 'top-2 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-white/45'
                : 'top-1/2 -translate-y-1/2 text-base text-white/40'
            } ${error ? 'text-red-300/80' : focused ? 'text-[#DCF87C]/90' : ''}`}
          >
            Email address
          </label>
          <input
            id={id}
            type="email"
            inputMode="email"
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={onBlur}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-err` : undefined}
            className="h-14 w-full bg-transparent px-4 pb-1.5 pt-5 text-base text-white outline-none placeholder:text-transparent"
          />
          {/* the drawn focus underline — appears, never faked */}
          <span
            aria-hidden
            className={`absolute bottom-0 left-0 h-[2px] rounded-full bg-[#DCF87C] transition-all duration-300 ${
              focused && !error ? 'w-full' : 'w-0'
            }`}
          />
          {/* valid tick */}
          <AnimatePresence>
            {valid && !error && (
              <motion.span
                initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#DCF87C]"
                aria-hidden
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="mt-2 min-h-[1.25rem] px-1 text-sm">
          {error ? (
            <p id={`${id}-err`} role="alert" className="text-red-300/90">
              {error}
            </p>
          ) : valid ? (
            <p className="text-[#DCF87C]/80">Looks right.</p>
          ) : (
            <p className="text-white/35">Type an address, then click away.</p>
          )}
        </div>
      </motion.div>

      <p className="text-[0.95rem] leading-relaxed text-white/60">
        The label is not a placeholder, so it never vanishes the moment you type and leave a half-filled form a grid of
        anonymous boxes. It validates on blur &mdash; the moment you leave the field having had your say &mdash; not on
        every keystroke, so it never scolds you for an address you have not finished. And it forgives live: fix the fault
        and the error clears as you type, rather than making you leave the field again to be let off. Under reduced motion
        the shake comes off; the colour, the message, and the announcement carry it instead.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Specimen 3 — the data, including the state nobody designs           */
/* ------------------------------------------------------------------ */

type DataState = 'loading' | 'ready' | 'empty'

const ROWS = [
  { title: 'Shipped the states page', meta: 'just now' },
  { title: 'Catalogued the ferrofluid', meta: 'yesterday' },
  { title: 'Upgraded the terminal shell', meta: '2 days ago' },
]

function SkeletonRow({ w, reduce }: { w: string; reduce: boolean | null }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="h-8 w-8 shrink-0 rounded-full bg-white/[0.06]" />
      <div className="flex-1 space-y-2">
        <span className={`block h-3 rounded bg-white/[0.07] ${w}`} />
        <span className="block h-2.5 w-16 rounded bg-white/[0.05]" />
      </div>
      {!reduce && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent"
          animate={{ x: ['-120%', '420%'] }}
          transition={{ duration: 1.4, ease: 'linear', repeat: Infinity }}
        />
      )}
    </div>
  )
}

function DataSpecimen() {
  const reduce = useReducedMotion()
  const [state, setState] = useState<DataState>('ready')

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,20rem)] lg:items-center">
      <div className="relative min-h-[13rem] overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-5">
        <p className="mb-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-white/35">Recent activity</p>
        <AnimatePresence mode="wait">
          {state === 'loading' && (
            <motion.div
              key="loading"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative divide-y divide-white/5"
            >
              <SkeletonRow w="w-3/4" reduce={reduce} />
              <SkeletonRow w="w-1/2" reduce={reduce} />
              <SkeletonRow w="w-2/3" reduce={reduce} />
            </motion.div>
          )}
          {state === 'ready' && (
            <motion.ul
              key="ready"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="divide-y divide-white/5"
            >
              {ROWS.map((r, i) => (
                <motion.li
                  key={r.title}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: reduce ? 0 : i * 0.06, duration: 0.3, ease: EASE }}
                  className="flex items-center gap-3 py-3"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DCF87C]/15 text-[#DCF87C]">
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  </span>
                  <span className="flex-1 text-sm text-white/80">{r.title}</span>
                  <span className="shrink-0 text-xs text-white/35">{r.meta}</span>
                </motion.li>
              ))}
            </motion.ul>
          )}
          {state === 'empty' && (
            <motion.div
              key="empty"
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex min-h-[9.5rem] flex-col items-center justify-center text-center"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-white/20 text-white/40">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
                  <path d="M4 7h16M4 12h10M4 17h7" strokeLinecap="round" />
                </svg>
              </span>
              <p className="mt-3 text-sm font-medium text-white/75">Nothing here yet</p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-white/40">
                When something ships, it lands here first. An empty list is a place, not a blank.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div>
        <Segmented
          idBase="data"
          label="Data state"
          value={state}
          onChange={setState}
          options={[
            { value: 'loading', label: 'Loading' },
            { value: 'ready', label: 'Loaded' },
            { value: 'empty', label: 'Empty' },
          ]}
        />
        <p className="mt-5 text-[0.95rem] leading-relaxed text-white/60">
          Three states, one view. The loading state holds the shape of what is coming with a soft shimmer, so the layout
          never lurches when the data lands. And the empty state is designed, not forgotten: a blank panel reads as broken,
          while a line of copy and a reason read as calm. The state nobody draws is the one that decides whether a quiet
          moment feels finished.
        </p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Specimen 4 — the done, confirmed in place                           */
/* ------------------------------------------------------------------ */

function DoneSpecimen() {
  const reduce = useReducedMotion()
  const [copied, copy] = useCopied(1600)
  // A real value, not a fabricated one — the site's single accent token, the
  // same thing the Design page hands you to copy.
  const sample = LIME

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-center">
      <div className="flex min-h-[9rem] items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-8">
        <button
          type="button"
          onClick={() => void copy(sample)}
          className="group inline-flex h-12 items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.03] px-5 text-sm font-semibold text-white/85 transition-colors hover:border-[#DCF87C]/50 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
          aria-label={copied ? 'Copied' : `Copy ${sample}`}
        >
          <span className="relative flex h-5 w-5 items-center justify-center">
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.svg
                  key="check"
                  viewBox="0 0 24 24"
                  className="absolute h-5 w-5 text-[#DCF87C]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  initial={reduce ? false : { opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.2 }}
                  aria-hidden
                >
                  <motion.path
                    d="M5 13l4 4L19 7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={reduce ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.35, ease: EASE }}
                  />
                </motion.svg>
              ) : (
                <motion.svg
                  key="copy"
                  viewBox="0 0 24 24"
                  className="absolute h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  initial={reduce ? false : { opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.2 }}
                  aria-hidden
                >
                  <rect x="9" y="9" width="11" height="11" rx="2" />
                  <path d="M5 15V5a2 2 0 0 1 2-2h10" />
                </motion.svg>
              )}
            </AnimatePresence>
          </span>
          <span className="tabular-nums">{copied ? 'Copied' : sample}</span>
        </button>
      </div>

      <p className="text-[0.95rem] leading-relaxed text-white/60">
        The press is answered where it happened. The clipboard icon cross-fades to a checkmark that draws itself in, right
        on the control you pressed, so the confirmation needs no toast in a far corner to be believed. It is the house
        idiom, used everywhere a link or a value is copied on this site, so a success always feels the same. Under reduced
        motion the draw and the cross-fade collapse to an instant, legible swap &mdash; still confirmed, just calm.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Specimen 5 — the toggle, and the rollback almost nobody draws       */
/* ------------------------------------------------------------------ */

// A switch that commits the UI the instant you touch it — the optimistic bet
// every snappy interface makes — and then has to live with the answer. When the
// save succeeds the bet was free. When it fails, the state nobody designs is the
// honest rollback: the control puts itself back the way it was and says so,
// rather than lying that the change stuck. You pick the outcome so both paths are
// drivable, because the failure path is the whole point.

type Outcome = 'succeeds' | 'fails'
type TogglePhase = 'idle' | 'pending' | 'rolledback'

const OUTCOMES: ReadonlyArray<{ value: Outcome; label: string }> = [
  { value: 'succeeds', label: 'Save succeeds' },
  { value: 'fails', label: 'Save fails' },
]

function ToggleSpecimen() {
  const reduce = useReducedMotion()
  const [outcome, setOutcome] = useState<Outcome>('succeeds')
  const [on, setOn] = useState(false) // the shown value — committed optimistically
  const [phase, setPhase] = useState<TogglePhase>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const labelId = useId()

  // Never leave a timer running past unmount.
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  function flip() {
    if (phase === 'pending') return // one request in flight at a time
    if (timer.current) clearTimeout(timer.current)
    const prev = on
    setOn(!prev) // optimistic: the UI commits now, before the server has spoken
    setPhase('pending')
    timer.current = setTimeout(() => {
      if (outcome === 'succeeds') {
        setPhase('idle') // the bet paid off; nothing has to move
      } else {
        setOn(prev) // the honest rollback — back to exactly where we were
        setPhase('rolledback')
      }
    }, reduce ? 420 : 900)
  }

  const status =
    phase === 'pending'
      ? 'Saving your choice'
      : phase === 'rolledback'
        ? "That didn't save — put back the way it was"
        : on
          ? 'Notifications on'
          : 'Notifications off'

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <span className="text-sm font-semibold text-white/50">What the server does</span>
        <Segmented
          options={OUTCOMES}
          value={outcome}
          onChange={(v) => {
            setOutcome(v)
            setPhase('idle')
          }}
          label="Choose whether the save succeeds or fails"
          idBase="toggle-outcome"
        />
      </div>

      <div className="flex items-center gap-5">
        {/* The switch itself — a real toggle you drive */}
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby={labelId}
          aria-busy={phase === 'pending'}
          onClick={flip}
          className="relative inline-flex h-10 w-[4.5rem] shrink-0 items-center rounded-full border border-white/10 p-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A] focus-visible:ring-[#DCF87C]/70"
          style={{ backgroundColor: on ? LIME : 'rgba(255,255,255,0.08)' }}
        >
          {/* a quiet pending ring, so the optimistic flip still admits it is unsettled */}
          <AnimatePresence>
            {phase === 'pending' && !reduce && (
              <motion.span
                className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#DCF87C]/50"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.2, 0.7, 0.2] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.1, ease: 'easeInOut', repeat: Infinity }}
                aria-hidden
              />
            )}
          </AnimatePresence>
          <motion.span
            layout
            className="relative z-10 h-8 w-8 rounded-full bg-[#0A0A0A] shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
            style={{ marginLeft: on ? 'auto' : 0 }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 34 }}
          />
        </button>

        <div className="min-w-0">
          <span id={labelId} className="block text-base font-semibold text-white/90">
            Email notifications
          </span>
          <div className="mt-1 h-5" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={status}
                className={`block text-sm ${phase === 'rolledback' ? 'text-[#F4A896]' : 'text-white/45'}`}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
              >
                {status}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <p className="mt-8 text-[0.95rem] leading-relaxed text-white/60">
        The flip is instant &mdash; the control trusts the save will land, because waiting on a spinner for a one-bit
        change feels broken. That optimism is cheap when it is right. When it is wrong, the state most work skips is this
        one: the switch slides back to exactly where it was and says plainly that the change did not stick, rather than
        sitting in a lie. A quiet ring marks the in-flight moment so the bet is never hidden. Under reduced motion the
        knob and the message settle at once &mdash; still honest, just without the travel.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */

const SPECIMENS: ReadonlyArray<{
  id: string
  num: string
  title: string
  lede: string
  render: () => JSX.Element
}> = [
  {
    id: 'button',
    num: '01',
    title: 'A button is seven buttons',
    lede: 'One control, and every state it owes you. Walk the vocabulary — rest, hover, focus, press, loading, done, disabled — and watch how much of a button lives outside its default.',
    render: () => <ButtonSpecimen />,
  },
  {
    id: 'field',
    num: '02',
    title: 'The field you can be wrong in',
    lede: 'A real input you drive. The care is in the moments around the typing: the label that stays, the validation that waits for you to finish, and the error that forgives you the instant you fix it.',
    render: () => <FieldSpecimen />,
  },
  {
    id: 'data',
    num: '03',
    title: 'The state nobody designs',
    lede: 'Data arrives in three states and most work draws one of them. The wait and the nothing decide whether a quiet view feels finished or broken.',
    render: () => <DataSpecimen />,
  },
  {
    id: 'toggle',
    num: '04',
    title: 'The rollback almost nobody draws',
    lede: 'A switch that commits the instant you touch it, then has to live with the answer. Pick what the server does and drive both paths — the free win, and the honest put-it-back when the optimistic bet loses.',
    render: () => <ToggleSpecimen />,
  },
  {
    id: 'done',
    num: '05',
    title: 'Confirm it where it happened',
    lede: 'The smallest state of all, and the easiest to fumble. Success belongs on the control you pressed, not in a banner somewhere else.',
    render: () => <DoneSpecimen />,
  },
]

export default function States() {
  return (
    <>
      <Seo
        title="States"
        description="A tour of the interface states most work ships as an afterthought — the hover, the focus ring, the press, the loading, the empty, the error, the done. Live, hand-built specimens, each with the plain reason the small moment matters."
      />
      <SectionNav sections={SECTIONS} />

      {/* HERO */}
      <header className="mx-auto w-full max-w-4xl px-6 pt-36 sm:pt-44">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          <Eyebrow>States</Eyebrow>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.05, ease: EASE }}
          className="mt-6 max-w-3xl font-display text-5xl font-bold leading-[1.04] tracking-tight sm:text-7xl"
        >
          The states nobody <GradientText>designs.</GradientText>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.14, ease: EASE }}
          className="mt-7 max-w-xl text-lg leading-relaxed text-white/55"
        >
          A control is designed when its default is drawn, and finished only when every one of its other states is too
          &mdash; the hover, the focus ring, the press, the wait, the empty, the error, the rollback, the done. The gap
          between fine and finished is almost always in the states nobody thinks to draw. Here are five, each a live thing
          you can drive, each with the plain reason it matters.
        </motion.p>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.22, ease: EASE }}
          className="mt-6 max-w-xl text-sm leading-relaxed text-white/40"
        >
          This is about the fabric under all the work, not any one piece of it. Everything here is hand-built and
          reduced-motion aware, like the rest of the site.
        </motion.p>
      </header>

      {/* THE SPECIMENS */}
      <div className="mx-auto w-full max-w-4xl px-6 pb-8 pt-4">
        {SPECIMENS.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-32 border-t border-white/10 py-16 first:border-t-0 sm:py-20">
            <Reveal>
              <Eyebrow id={s.id}>{`State ${s.num}`}</Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
                {s.title}
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/55">{s.lede}</p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="mt-10">{s.render()}</div>
            </Reveal>
          </section>
        ))}
      </div>

      {/* CLOSING — out to the siblings, so no single thread reads as the whole story */}
      <section className="mx-auto w-full max-w-4xl px-6 pb-28 pt-6">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 sm:p-12">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Care is mostly in the states.
            </h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/60">
              The default is the easy part. What separates a fine interface from a finished one is almost always the
              handling of the moments around it &mdash; the wait, the slip, the nothing, the done.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/taste"
                className="rounded-full bg-[#DCF87C] px-6 py-3 text-sm font-semibold text-black transition hover:brightness-105"
              >
                See the same care as a delta
              </Link>
              <Link
                to="/craft"
                className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white/85 transition hover:border-[#DCF87C]/60 hover:text-white"
              >
                On motion
              </Link>
              <Link
                to="/library"
                className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white/85 transition hover:border-[#DCF87C]/60 hover:text-white"
              >
                The whole catalogue
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
