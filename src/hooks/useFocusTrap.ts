import { useEffect, type RefObject } from 'react'

// The standard focusable set a Tab cycle should visit — matching the one the
// shared Modal uses — minus anything disabled or explicitly out of tab order.
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    // Skip anything laid out away (display:none / a collapsed panel) so Tab
    // never lands on something the eye can't see — but keep whatever currently
    // holds focus, so a mid-animation element isn't dropped from the cycle.
    (el) => el.offsetParent !== null || el === document.activeElement,
  )
}

/**
 * Keeps keyboard focus inside an open dialog, then hands it back on close.
 *
 * Three behaviours every modal surface owes a keyboard user, written once here
 * so the hand-rolled dialogs (the command palette, the playground finder, the
 * lightbox, the mobile menu) inherit exactly what the shared `Modal` already
 * does for the dialogs built on it:
 *
 * - **Focus moves in.** On open, focus lands on `initialFocus` if given, else
 *   the first focusable in the panel, else the panel itself — so a screen
 *   reader announces the dialog and the next Tab starts inside it. If focus is
 *   already inside the panel (a consumer autofocused its own field), we leave
 *   it be.
 * - **Tab is trapped.** Tab past the last focusable wraps to the first, and
 *   Shift+Tab past the first wraps to the last, so focus can never fall back to
 *   the page behind the dialog. Handled on a capturing document listener, so it
 *   works wherever focus currently sits.
 * - **Focus is restored.** On close, focus returns to whatever held it when the
 *   dialog opened — but only if focus is still inside the closing panel, so we
 *   never yank it from wherever the user has since moved.
 *
 * Deliberately orthogonal: it does NOT handle Escape or body-scroll lock. Each
 * dialog keeps its own (they already had both), and pairing is explicit at the
 * call site. The panel element should carry `tabIndex={-1}` so the fallback
 * focus target can actually hold focus.
 */
export function useFocusTrap(
  active: boolean,
  panelRef: RefObject<HTMLElement | null>,
  options: {
    /** Where focus should land on open. Falls back to first focusable / panel. */
    initialFocus?: RefObject<HTMLElement | null>
    /** Return focus to the opener on close. Default true. */
    restoreFocus?: boolean
  } = {},
) {
  const { initialFocus, restoreFocus = true } = options

  useEffect(() => {
    if (!active) return
    if (typeof document === 'undefined') return

    const restoreTo = document.activeElement as HTMLElement | null

    // Move focus in on the next frame, so the panel and any child effects /
    // browser autofocus have mounted first.
    const raf = requestAnimationFrame(() => {
      const panel = panelRef.current
      if (!panel || panel.contains(document.activeElement)) return
      const target = initialFocus?.current ?? panel.querySelector<HTMLElement>(FOCUSABLE) ?? panel
      target.focus()
    })

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const items = focusables(panel)
      if (items.length === 0) {
        // Nothing to land on but the panel — hold focus there.
        e.preventDefault()
        panel.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const activeEl = document.activeElement
      if (e.shiftKey && (activeEl === first || activeEl === panel)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && activeEl === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKeyDown, true)
      const panel = panelRef.current
      if (restoreFocus && restoreTo && panel && panel.contains(document.activeElement)) {
        restoreTo.focus?.()
      }
    }
  }, [active, panelRef, initialFocus, restoreFocus])
}
