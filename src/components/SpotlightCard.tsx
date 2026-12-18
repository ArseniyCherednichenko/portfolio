import { useEffect, useRef, useState, type ReactNode, type MouseEvent } from 'react'
import { motion, useMotionValue, useMotionTemplate, useReducedMotion } from 'framer-motion'

// Card with a lime radial glow that follows the cursor on hover.
//
// The tracking is a motion affordance, so it engages only where a cursor can
// drive it (a fine pointer) and where motion is welcome. Under reduced motion —
// the OS setting or the site's own Calm preference, both read through one
// useReducedMotion() — or on a touch screen, the glow stops chasing the pointer
// and rests as a calm, centred wash that still warms the card on hover. The
// reveal itself is a plain opacity transition either way, so the card never
// goes flat; only the chasing stops.
export function SpotlightCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const [finePointer, setFinePointer] = useState(false)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const background = useMotionTemplate`radial-gradient(440px circle at ${x}px ${y}px, rgba(220,248,124,0.12), transparent 60%)`

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const fine = window.matchMedia('(pointer: fine)')
    const update = () => setFinePointer(fine.matches)
    update()
    fine.addEventListener('change', update)
    return () => fine.removeEventListener('change', update)
  }, [])

  const tracking = finePointer && !reduce

  function onMove(e: MouseEvent<HTMLDivElement>) {
    if (!tracking) return
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    x.set(e.clientX - r.left)
    y.set(e.clientY - r.top)
  }

  return (
    <div
      ref={ref}
      onMouseMove={tracking ? onMove : undefined}
      className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition-colors hover:border-[#DCF87C]/30 ${className}`}
    >
      <motion.div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        // When tracking, the glow rides the cursor; otherwise it sits as a soft
        // centred wash so hover still lifts the card without anything chasing.
        style={
          tracking
            ? { background }
            : {
                background:
                  'radial-gradient(440px circle at 50% 50%, rgba(220,248,124,0.10), transparent 60%)',
              }
        }
      />
      <div className="relative">{children}</div>
    </div>
  )
}
