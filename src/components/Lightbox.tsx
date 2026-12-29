import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useFocusTrap } from '../hooks/useFocusTrap'

const EASE = [0.16, 1, 0.3, 1] as const

// How far a zoomable viewer magnifies when you click into it.
const ZOOM = 2.1
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

// A focused fullscreen viewer for visual content. Darkens everything else,
// springs the content up to fill the frame, and closes on Escape, backdrop
// click, or the close control. Locks body scroll while open — padding back the
// vanished scrollbar's width so the page underneath never jumps sideways as it
// opens, the same no-shift lock the shared Modal does — and respects
// reduced-motion (it cross-fades instead of scaling).
//
// Pass `zoomable` for content that rewards a closer look (fine vector art, a
// detailed figure): a click magnifies toward the point you clicked and the
// pointer then pans the magnified view, so you can read the detail in place;
// a second click, or Enter/Space from the keyboard, resets it. The zoom is
// direct manipulation, so it stays available under reduced motion — only the
// spring that eases the scale is dropped there, matching the site's Lens.
export function Lightbox({
  open,
  onClose,
  children,
  caption,
  zoomable = false,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  caption?: string
  /** Let a click magnify the content and the pointer pan it. Default false. */
  zoomable?: boolean
}) {
  const reduce = useReducedMotion()
  const panelRef = useRef<HTMLDivElement>(null)

  // Zoom state for a `zoomable` viewer: whether it is magnified, and the origin
  // (in %) the magnification is anchored to — set from where you click, then
  // tracked by the pointer so moving the cursor pans the enlarged view.
  const [zoomed, setZoomed] = useState(false)
  const [origin, setOrigin] = useState({ x: 50, y: 50 })

  // Always open at 1x: reset the moment the viewer closes, so it never reopens
  // mid-zoom on stale coordinates.
  useEffect(() => {
    if (!open) {
      setZoomed(false)
      setOrigin({ x: 50, y: 50 })
    }
  }, [open])

  const trackPointer = (e: { currentTarget: HTMLElement; clientX: number; clientY: number }) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    setOrigin({
      x: clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((e.clientY - rect.top) / rect.height) * 100, 0, 100),
    })
  }

  // Trap Tab within the viewer (the close control, plus any focusables in the
  // content) and hand focus back to whatever opened it on close.
  useFocusTrap(open, panelRef)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    // Lock body scroll, but compensate for the scrollbar that vanishes with it:
    // without padding its width back, removing the scrollbar widens the viewport
    // and shoves every fixed/centred thing sideways as the viewer opens. This
    // matches the shared Modal's no-shift lock.
    const { body, documentElement } = document
    const prevOverflow = body.style.overflow
    const prevPad = body.style.paddingRight
    const barWidth = window.innerWidth - documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (barWidth > 0) body.style.paddingRight = `${barWidth}px`
    return () => {
      document.removeEventListener('keydown', onKey)
      body.style.overflow = prevOverflow
      body.style.paddingRight = prevPad
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          tabIndex={-1}
          className="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-black/85 p-4 outline-none backdrop-blur-md sm:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={caption ?? 'Expanded view'}
        >
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white/70 transition-colors hover:border-white/40 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black/60"
          >
            <span aria-hidden className="text-2xl leading-none">&times;</span>
          </button>

          <motion.div
            className="w-full max-w-4xl"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 18 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.4, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            {zoomable ? (
              <button
                type="button"
                aria-pressed={zoomed}
                aria-label={zoomed ? 'Reset zoom' : 'Zoom in to examine'}
                onClick={(e) => {
                  // A keyboard-activated click reports no coordinates
                  // (detail 0) — anchor the zoom to the centre then, and to
                  // the click point when a pointer drives it.
                  if (!zoomed) {
                    if (e.detail === 0) setOrigin({ x: 50, y: 50 })
                    else trackPointer(e)
                  }
                  setZoomed((z) => !z)
                }}
                onPointerMove={(e) => {
                  if (zoomed && e.pointerType !== 'touch') trackPointer(e)
                }}
                className={`block w-full overflow-hidden rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 ${
                  zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              >
                <motion.div
                  animate={{ scale: zoomed ? ZOOM : 1 }}
                  style={{ transformOrigin: `${origin.x}% ${origin.y}%` }}
                  transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 30 }}
                >
                  {children}
                </motion.div>
              </button>
            ) : (
              children
            )}
            {caption && (
              <p className="mt-4 text-center text-sm text-white/55">{caption}</p>
            )}
            {zoomable && (
              <p className="mt-2 text-center text-xs font-medium uppercase tracking-[0.18em] text-white/35">
                {zoomed ? 'Click to reset' : 'Click to zoom in'}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
