import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

// The message composer — the reply box, the comment field, the new-post sheet.
//
// It exists because the single most-typed-into control on the web is almost
// never built with any care. The naive version is one fixed-height <textarea>
// with a Send button beside it, and it gets three things wrong that anyone who
// has actually written in one feels immediately. This rebuilds it to get those
// three right, and to make the moment of sending worth something.
//
// (1) It grows with what you write. A composer that stays one line tall forces
// you to scroll a box two centimetres high to re-read your own sentence; one
// that is permanently huge wastes the page when you have typed nothing. So this
// one measures its own content every keystroke — reset to auto, read the real
// scrollHeight, set that as the height — and climbs line by line with the text,
// up to a ceiling where it finally starts to scroll. It shrinks back down when
// you delete, so the field is always exactly as tall as the words in it.
//
// (2) It shows you the budget before you blow it. A character limit you only
// learn about by being truncated is a trap; a bare "0 / 280" is noise. So the
// limit lives in a ring that fills as you type and only speaks up when it
// matters — it rides the accent lime while you have room, warms to amber in the
// last stretch, and turns red and names the overage once you cross the line,
// at which point Send simply refuses rather than silently cutting your words.
//
// (3) Sending is an event, not a disappearance. This is the deliberate opposite
// of the VanishInput beside it in the family: that one dissolves your words into
// particles to say "gone". This one does the reverse — the message lifts out of
// the field and settles onto a stack above it, so you watch it *land* among the
// things you have already said. The stack is the running thread; the newest card
// rises in on a spring from where the composer sits.
//
// Honesty: the thread lives only in this browser tab and clears on reload. It is
// a demonstration of the control, not a box wired to anyone's inbox — nothing
// you type leaves the page.
//
// Reduced motion gets the real behaviour, not a broken one: the rise-and-settle
// drops to a plain appearance, the ring updates without a sweep, and the field,
// the budget, the keyboard send, and the clearing thread all work exactly the
// same.

interface Sent {
  id: number
  text: string
}

const RING = 18 // ring radius in the 44-box svg
const CIRC = 2 * Math.PI * RING

export function Composer({
  className = '',
  limit = 280,
  placeholder = 'Write something. Shift+Enter for a new line.',
}: {
  className?: string
  limit?: number
  placeholder?: string
}) {
  const reduce = useReducedMotion()
  const [text, setText] = useState('')
  const [thread, setThread] = useState<Sent[]>([])
  const taRef = useRef<HTMLTextAreaElement>(null)
  const nextId = useRef(0)
  const labelId = useId()
  const countId = useId()

  const len = text.length
  const remaining = limit - len
  const over = remaining < 0
  const empty = text.trim().length === 0
  const canSend = !empty && !over
  const frac = Math.min(len / limit, 1)

  // Autosize: collapse to measure, then grow to fit the content up to the cap
  // the CSS max-height enforces. Runs before paint so the field never flickers
  // at the wrong height.
  useLayoutEffect(() => {
    const el = taRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  const send = useCallback(() => {
    const value = text.trim()
    if (!value || value.length > limit) return
    setThread((prev) => [{ id: nextId.current++, text: value }, ...prev])
    setText('')
    // Return the caret to the field so a run of messages flows without reaching
    // for the mouse between each.
    requestAnimationFrame(() => taRef.current?.focus())
  }, [text, limit])

  function onKeyDown(e: ReactKeyboardEvent<HTMLTextAreaElement>) {
    // Cmd/Ctrl+Enter sends — the convention every chat and comment box shares —
    // while a bare Enter keeps adding lines, so the field never swallows a
    // paragraph break.
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      send()
    }
  }

  const ringColor = over ? '#f87171' : remaining <= 40 ? '#fbbf24' : '#DCF87C'

  return (
    <div className={`mx-auto w-full max-w-xl ${className}`}>
      {/* The thread — newest on top, each card having risen out of the field. */}
      {thread.length > 0 && (
        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between px-1">
            <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-white/40">
              Thread
            </h4>
            <button
              type="button"
              onClick={() => setThread([])}
              className="rounded-full px-2 py-1 text-xs text-white/40 transition-colors hover:text-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60"
            >
              Clear
            </button>
          </div>
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {thread.map((m) => (
                <motion.li
                  key={m.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: 26, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
                  transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-relaxed text-white/80"
                >
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      )}

      {/* The composer. */}
      <div
        className={`rounded-3xl border bg-white/[0.03] p-3 transition-colors ${
          over ? 'border-red-400/40' : 'border-white/10 focus-within:border-[#DCF87C]/40'
        }`}
      >
        <label id={labelId} htmlFor={`${labelId}-ta`} className="sr-only">
          Message
        </label>
        <textarea
          ref={taRef}
          id={`${labelId}-ta`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder={placeholder}
          aria-describedby={countId}
          className="block max-h-56 w-full resize-none bg-transparent px-2 py-1.5 text-[15px] leading-relaxed text-white placeholder:text-white/30 focus:outline-none"
        />

        <div className="mt-2 flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3">
            {/* The budget ring. Decorative — the count beside it is the
                accessible reading, so the ring is hidden from the tree. */}
            <svg width="26" height="26" viewBox="0 0 44 44" aria-hidden className="-rotate-90">
              <circle cx="22" cy="22" r={RING} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
              <motion.circle
                cx="22"
                cy="22"
                r={RING}
                fill="none"
                stroke={ringColor}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={CIRC}
                animate={{ strokeDashoffset: CIRC * (1 - frac) }}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 32 }}
              />
            </svg>
            <span
              id={countId}
              aria-live="polite"
              className={`text-xs tabular-nums ${
                over ? 'text-red-400' : remaining <= 40 ? 'text-amber-400' : 'text-white/40'
              }`}
            >
              {over ? `${-remaining} over` : `${remaining} left`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <kbd className="hidden rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-white/35 sm:inline">
              {navigatorIsMac() ? 'Cmd' : 'Ctrl'}+Enter
            </kbd>
            <button
              type="button"
              onClick={send}
              disabled={!canSend}
              className="rounded-full bg-[#DCF87C] px-4 py-1.5 text-sm font-semibold text-black transition-[opacity,transform] hover:brightness-105 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              Send
            </button>
          </div>
        </div>
      </div>

      <p className="mt-2 px-1 text-center text-xs text-white/30">
        A demo. The thread lives only in this tab and nothing you type leaves the page.
      </p>
    </div>
  )
}

// Best-effort platform hint for the shortcut label only — never used for logic.
function navigatorIsMac(): boolean {
  if (typeof navigator === 'undefined') return true
  return /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '')
}
