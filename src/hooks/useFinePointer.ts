import { useEffect, useState } from 'react'

// Reports whether the visitor is driving the page with a fine pointer — a real
// mouse or trackpad — rather than a touch screen. Cursor-driven affordances
// (a magnetic pull, a glow that chases the pointer, hover-to-flip) only make
// sense there, so they read this and stand down everywhere else, resting in a
// calm, fully-legible state instead.
//
// It mirrors the live `matchMedia('(pointer: fine)')` query, re-evaluating if
// the input situation changes mid-session (a tablet gaining a trackpad, a
// laptop switching to its touchscreen). It starts `false` so the touch-safe
// path is what renders first and any brief server/first-paint pass never
// assumes a cursor; the real value lands on mount.
//
// Pair it with `useReducedMotion()` at the call site when the affordance is
// also a motion effect — the two guards are orthogonal (a fine pointer with
// motion suppressed should still stand the effect down).
export function useFinePointer(): boolean {
  const [fine, setFine] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const query = window.matchMedia('(pointer: fine)')
    const update = () => setFine(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return fine
}
