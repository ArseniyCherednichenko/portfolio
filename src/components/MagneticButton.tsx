import { useRef, type MouseEvent, type ReactNode, type PointerEvent } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useFinePointer } from '../hooks/useFinePointer'

// Link/button that gently pulls toward the cursor (magnetic effect). Renders an
// anchor when given `href`, otherwise a real <button> (for in-app actions like
// opening a dialog or triggering print), so callers get the same feel either
// way without reaching for a bare element.
//
// A same-origin route (an href that starts with "/") is navigated client-side
// through the router on a plain click, so the signature page transition plays
// instead of the browser doing a full reload that white-flashes the whole app.
// The element stays a real <a href> — right-click, open-in-new-tab, and a
// modified click (cmd/ctrl/shift/alt or a non-primary button) all fall through
// to the browser untouched, so nothing a real link can do is lost. External
// links (mailto:, http) and in-page anchors keep their native behaviour; a bare
// "#" (a demo placeholder) is held still rather than jumping the page to top.
//
// The pull is a motion affordance, so it earns its keep only where motion is
// welcome and a cursor can actually drive it: it engages solely on a device
// with a fine pointer (matchMedia '(pointer: fine)'), and it stands down the
// moment reduced motion is asked for — whether by the OS or by the site's own
// Calm preference, both read through one useReducedMotion(). On a touch screen,
// or under reduced motion, the control rests perfectly centred and still, with
// the honest tap feedback and hover brightness carrying the interaction
// instead. `strength` scales how far it leans (0 = inert, 1 = tracks the
// cursor one-to-one); the default keeps the long-standing subtle lean.
// How much further the label leans than the shell, as a fraction of the shell's
// own lean — the parallax depth. Small on purpose: enough to feel dimensional,
// never enough to float the content off its button.
const DEPTH = 0.22

type MagneticButtonProps = {
  children: ReactNode
  href?: string
  onClick?: () => void
  type?: 'button' | 'submit'
  className?: string
  /** How far the control leans toward the pointer, 0..1. Default 0.35. */
  strength?: number
}

export function MagneticButton({
  children,
  href,
  onClick,
  type = 'button',
  className = '',
  strength = 0.35,
}: MagneticButtonProps) {
  const ref = useRef<HTMLElement>(null)
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  // Only lean toward the cursor on a device that actually has one.
  const finePointer = useFinePointer()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 })
  // The label leans a touch further than the shell it sits in. Nested inside the
  // moving element, this extra offset reads as parallax depth — the surface
  // tipping under the cursor rather than sliding flat — and settles on the same
  // spring so the two never fight. Kept small (DEPTH) so the content stays
  // visibly anchored to its button.
  const ix = useMotionValue(0)
  const iy = useMotionValue(0)
  const six = useSpring(ix, { stiffness: 220, damping: 16, mass: 0.4 })
  const siy = useSpring(iy, { stiffness: 220, damping: 16, mass: 0.4 })

  const magnetic = finePointer && !reduce

  // A same-origin route — "/work", "/#work" — but not a protocol-relative
  // "//host" link, which is external.
  const isRoute = !!href && href.startsWith('/') && !href.startsWith('//')

  // Intercept a plain left-click on an internal link and hand it to the router,
  // so the page transition plays rather than the browser reloading. A modified
  // or non-primary click, or an already-handled event, is left to the browser.
  function onAnchorClick(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.()
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return
    }
    if (href === '#') {
      e.preventDefault()
      return
    }
    if (isRoute) {
      e.preventDefault()
      navigate(href!)
    }
  }

  function onMove(e: PointerEvent<HTMLElement>) {
    if (!magnetic) return
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    x.set(dx * strength)
    y.set(dy * strength)
    ix.set(dx * strength * DEPTH)
    iy.set(dy * strength * DEPTH)
  }
  function reset() {
    x.set(0)
    y.set(0)
    ix.set(0)
    iy.set(0)
  }

  // When the magnet is off, the springs rest at zero and never read the
  // pointer, so the element sits exactly where layout places it.
  const shared = {
    onPointerMove: magnetic ? onMove : undefined,
    onPointerLeave: magnetic ? reset : undefined,
    style: magnetic ? { x: sx, y: sy } : undefined,
    whileTap: { scale: 0.96 },
    className: `inline-flex items-center justify-center transition-[filter] hover:brightness-105 ${className}`,
  } as const

  // When the magnet is live the label rides its own, deeper-leaning spring in a
  // nested span; at rest (touch / reduced motion) the children render straight
  // into the control with no extra wrapper, exactly as before.
  const content = magnetic ? (
    <motion.span style={{ x: six, y: siy }} className="inline-flex items-center justify-center">
      {children}
    </motion.span>
  ) : (
    children
  )

  if (href) {
    return (
      <motion.a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={href}
        onClick={onAnchorClick}
        {...shared}
      >
        {content}
      </motion.a>
    )
  }

  return (
    <motion.button ref={ref as React.RefObject<HTMLButtonElement>} type={type} onClick={onClick} {...shared}>
      {content}
    </motion.button>
  )
}
