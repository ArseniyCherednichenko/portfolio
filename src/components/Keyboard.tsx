import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { Modal } from './Modal'
import { GradientText } from './GradientText'

// Site-wide keyboard navigation system.
//
// Two layers, both honest about what they do:
//  - "Go to" chords: tap `g`, then a destination key (h/w/a/t/p/c) to jump
//    between pages without reaching for the mouse — a small badge shows the
//    chord is armed, and it disarms after a short window or on any other key.
//  - A shortcuts help dialog, opened with `?`, that documents every shortcut
//    the site responds to (this, the command palette, escape).
//
// Global key handling bails whenever the user is typing in a field or any
// modal is open (detected via an `[aria-modal="true"]` element), so it never
// fights the command palette, contact dialog, or lightbox. Reduced-motion
// aware throughout.

type GoTarget = { key: string; to: string; label: string }

// Single source of truth for the "go to" chords, reused by the help dialog.
export const GO_TARGETS: GoTarget[] = [
  { key: 'h', to: '/', label: 'Home' },
  { key: 'w', to: '/work', label: 'Work' },
  { key: 'x', to: '/range', label: 'The range' },
  { key: 'a', to: '/about', label: 'About' },
  { key: 't', to: '/toolkit', label: 'Toolkit' },
  { key: 'p', to: '/playground', label: 'Playground' },
  { key: 'e', to: '/reel', label: 'The reel' },
  { key: 'j', to: '/writing', label: 'Writing' },
  { key: 'n', to: '/now', label: 'Now' },
  { key: 'u', to: '/uses', label: 'Uses' },
  { key: 'c', to: '/contact', label: 'Contact' },
  { key: 'l', to: '/colophon', label: 'Colophon' },
  { key: 'v', to: '/principles', label: 'Principles' },
  { key: 'q', to: '/answers', label: 'Answers' },
  { key: 'm', to: '/craft', label: 'On motion' },
  { key: 'f', to: '/taste', label: 'Taste' },
  { key: 'd', to: '/design', label: 'Design language' },
  { key: 'r', to: '/resume', label: 'Résumé' },
  { key: 'o', to: '/bio', label: 'Bio' },
  { key: 's', to: '/terminal', label: 'Terminal' },
  { key: 'b', to: '/changelog', label: 'Changelog' },
  { key: 'i', to: '/contents', label: 'Index' },
  { key: 'k', to: '/atlas', label: 'Atlas' },
  { key: 'y', to: '/library', label: 'Library' },
  { key: '0', to: '/numbers', label: 'By the numbers' },
  { key: 'z', to: '/arcade', label: 'The arcade' },
]

const CHORD_WINDOW_MS = 1400

// How long an armed chord waits, untouched, before the compact badge expands
// into the full destination sheet. Short enough that a reader who pauses gets
// help with time to spare inside the 1400ms chord window, long enough that a
// fast, muscle-memory chord resolves before the sheet ever appears — so the
// cheat-sheet rewards hesitation without ever slowing down the people who
// already know the keys. Progressive disclosure on the leader key.
const CHORD_REVEAL_MS = 420

type Ctx = { openShortcuts: () => void }
const KeyboardContext = createContext<Ctx | null>(null)

export function useShortcuts() {
  const ctx = useContext(KeyboardContext)
  if (!ctx) throw new Error('useShortcuts must be used within KeyboardProvider')
  return ctx
}

// True when a global shortcut should be ignored: the user is typing into a
// form control / contenteditable, or a modal surface is currently open.
function shouldIgnore(e: KeyboardEvent): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return true
  const t = e.target as HTMLElement | null
  if (t) {
    const tag = t.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return true
  }
  if (document.querySelector('[aria-modal="true"]')) return true
  return false
}

export function KeyboardProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [helpOpen, setHelpOpen] = useState(false)
  const [armed, setArmed] = useState(false)
  const armedRef = useRef(false)
  const timerRef = useRef<number | undefined>(undefined)

  const openShortcuts = useCallback(() => setHelpOpen(true), [])
  const closeShortcuts = useCallback(() => setHelpOpen(false), [])

  const disarm = useCallback(() => {
    armedRef.current = false
    setArmed(false)
    if (timerRef.current) window.clearTimeout(timerRef.current)
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (shouldIgnore(e)) return

      // Second keystroke of a chord: resolve a destination, otherwise disarm.
      if (armedRef.current) {
        const key = e.key.toLowerCase()
        const target = GO_TARGETS.find((g) => g.key === key)
        disarm()
        if (target) {
          e.preventDefault()
          navigate(target.to)
        }
        return
      }

      // `?` (shift + /) opens the help dialog.
      if (e.key === '?') {
        e.preventDefault()
        setHelpOpen(true)
        return
      }

      // `g` arms the "go to" chord.
      if (e.key.toLowerCase() === 'g') {
        e.preventDefault()
        armedRef.current = true
        setArmed(true)
        if (timerRef.current) window.clearTimeout(timerRef.current)
        timerRef.current = window.setTimeout(disarm, CHORD_WINDOW_MS)
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [navigate, disarm])

  const value = useMemo(() => ({ openShortcuts }), [openShortcuts])

  return (
    <KeyboardContext.Provider value={value}>
      {children}
      <ChordHint armed={armed} />
      <ShortcutsDialog open={helpOpen} onClose={closeShortcuts} />
    </KeyboardContext.Provider>
  )
}

// The armed-chord indicator. It opens as a compact badge confirming the chord
// is live, and — if the reader pauses rather than striking a second key — it
// expands in place into the full "go to" sheet: every destination laid out with
// its key, read straight from GO_TARGETS so the cheat-sheet can never drift from
// the chords it documents. This turns an opaque leader key into something
// self-documenting on every page, not only on /keyboard, while a fast chord
// still resolves before the sheet is ever drawn. Purely presentational and
// pointer-events-none: it only ever tells you what you can press.
function ChordHint({ armed }: { armed: boolean }) {
  const reduce = useReducedMotion()
  const [expanded, setExpanded] = useState(false)

  // Start collapsed each time the chord arms, then reveal the sheet after a
  // short dwell with no second keystroke. Under reduced motion the dwell is
  // dropped so the sheet is simply present, with no timed movement.
  useEffect(() => {
    if (!armed) {
      setExpanded(false)
      return
    }
    if (reduce) {
      setExpanded(true)
      return
    }
    setExpanded(false)
    const t = window.setTimeout(() => setExpanded(true), CHORD_REVEAL_MS)
    return () => window.clearTimeout(t)
  }, [armed, reduce])

  return (
    <AnimatePresence>
      {armed && (
        <motion.div
          className="pointer-events-none fixed bottom-6 left-1/2 z-[130] w-[min(92vw,34rem)] max-w-[34rem] -translate-x-1/2 overflow-hidden rounded-2xl border border-white/12 bg-[#141416]/95 shadow-2xl shadow-black/60 ring-1 ring-black/40 backdrop-blur-md"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97 }}
          transition={{ duration: reduce ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Header — always shown the instant the chord arms. */}
          <div className="flex items-center gap-2 px-4 py-2.5 text-xs text-white/60">
            <Key>g</Key>
            <span className="text-white/35">then</span>
            <span className="text-white/55">a page key</span>
            <span aria-hidden className="ml-0.5 h-1.5 w-1.5 rounded-full bg-[#DCF87C]" />
            <span className="ml-auto hidden text-[10px] uppercase tracking-[0.18em] text-white/25 sm:inline">
              {GO_TARGETS.length} pages
            </span>
          </div>

          {/* The full destination sheet, revealed on a pause. */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="border-t border-white/8 px-3 pb-3 pt-2.5"
              >
                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-3">
                  {GO_TARGETS.map((g, i) => (
                    <motion.div
                      key={g.key}
                      initial={reduce ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: reduce ? 0 : 0.2, delay: reduce ? 0 : i * 0.012, ease: [0.16, 1, 0.3, 1] }}
                      className="flex items-center justify-between gap-3 rounded-md px-2 py-1"
                    >
                      <span className="truncate text-[12.5px] leading-none text-white/65">{g.label}</span>
                      <Key>{g.key === '0' ? '0' : g.key.toUpperCase()}</Key>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

type Row = { keys: string[]; label: string; chain?: boolean }
type Section = { title: string; rows: Row[] }

const SECTIONS: Section[] = [
  {
    title: 'Go to',
    rows: GO_TARGETS.map((g) => ({ keys: ['g', g.key], label: g.label, chain: true })),
  },
  {
    title: 'Command',
    rows: [
      { keys: ['⌘', 'K'], label: 'Open the command palette' },
      { keys: ['?'], label: 'Show this shortcuts panel' },
      { keys: ['esc'], label: 'Close any open dialog' },
    ],
  },
]

function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion()
  return (
    <Modal open={open} onClose={onClose} label="Keyboard shortcuts">
      <div className="pr-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DCF87C]/80">
          Keyboard
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">
          <GradientText>Shortcuts</GradientText>
        </h2>
        <p className="mt-2 text-sm text-white/45">
          This site is built to be driven from the keyboard. Tap{' '}
          <Key>g</Key> then a page key to move around.
        </p>
      </div>

      <div className="mt-6 space-y-6">
        {SECTIONS.map((section, si) => (
          <div key={section.title}>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/30">
              {section.title}
            </p>
            <ul className="space-y-1">
              {section.rows.map((row, ri) => (
                <motion.li
                  key={row.label}
                  className="flex items-center justify-between gap-4 rounded-lg px-3 py-2 transition-colors hover:bg-white/[0.03]"
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: reduce ? 0 : 0.28,
                    delay: reduce ? 0 : 0.04 * (si * 4 + ri),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <span className="text-sm text-white/70">{row.label}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    {row.keys.map((k, i) => (
                      <span key={i} className="flex items-center gap-1">
                        {i > 0 && (
                          <span className="text-[10px] text-white/25">
                            {row.chain ? 'then' : ''}
                          </span>
                        )}
                        <Key>{k}</Key>
                      </span>
                    ))}
                  </span>
                </motion.li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <Link
        to="/keyboard"
        onClick={onClose}
        className="group mt-6 flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/[0.02] px-3.5 py-3 transition-colors hover:border-[#DCF87C]/40 hover:bg-[#DCF87C]/[0.05]"
      >
        <span className="text-sm text-white/70 transition-colors group-hover:text-white">
          See the whole keyboard, playable
        </span>
        <span aria-hidden className="text-[#DCF87C]/70 transition-transform duration-300 group-hover:translate-x-1">
          &rarr;
        </span>
      </Link>
    </Modal>
  )
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-w-[1.6rem] items-center justify-center rounded-md border border-white/15 bg-white/[0.04] px-1.5 py-1 text-[11px] font-medium text-white/65 shadow-[0_1px_0_rgba(0,0,0,0.4)]">
      {children}
    </kbd>
  )
}
