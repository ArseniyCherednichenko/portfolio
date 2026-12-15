import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router-dom'
import { CONTENTS } from '../data/contents'

// Route focus + announcement for the single-page app.
//
// A site with client-side routing has a well-known accessibility hole: when you
// follow a link, the browser does NOT reload, so it never moves focus or tells
// a screen reader that anything changed. A keyboard user is left with focus on
// the link they just clicked (now pointing at a page that scrolled away), and a
// screen-reader user hears nothing — the content silently swaps under them. The
// markup here was already set up for the fix (the <main> carries id
// "main-content" and tabIndex={-1}, and the SkipLink targets it) but nothing
// actually drove it on navigation. This closes that loop two ways at once, the
// pattern Reach Router / Gatsby popularised:
//
//   1. On each navigation, move keyboard focus to the top of the freshly
//      mounted <main>, so the next Tab continues from the new page rather than
//      from the stale link. The <main> has `outline-none`, so this programmatic
//      focus shows no jarring ring; `preventScroll` keeps it from fighting the
//      ScrollManager's scroll-to-top/anchor.
//   2. Politely announce the new page's name through a persistent visually
//      hidden live region, so assistive tech says where you landed.
//
// The page name is read from the canonical /contents index (data/contents.ts),
// the same source the sitemap and command palette derive from, so an
// announcement can never drift from a page's real title.

const EVENT_PREFIX = 'Navigated to '

// pathname -> human title, flattened from the /contents sections. First match
// wins (a path appears once in the index).
const PAGE_NAMES: Record<string, string> = (() => {
  const map: Record<string, string> = {}
  for (const section of CONTENTS) {
    for (const entry of section.entries) {
      const clean = entry.to.split('#')[0].split('?')[0] || '/'
      if (!(clean in map)) map[clean] = entry.title
    }
  }
  return map
})()

// Resolve a pathname to a spoken page name. Static pages hit the index directly;
// detail routes (/work/:slug, /writing/:slug, /range/:id) fall back to their
// section title, then to a Title-cased first segment, so nothing is ever
// announced as a bare slug and nothing is invented.
function pageName(pathname: string): string {
  if (PAGE_NAMES[pathname]) return PAGE_NAMES[pathname]
  const seg = pathname.split('/').filter(Boolean)[0]
  if (!seg) return PAGE_NAMES['/'] ?? 'Home'
  if (PAGE_NAMES[`/${seg}`]) return PAGE_NAMES[`/${seg}`]
  return seg.charAt(0).toUpperCase() + seg.slice(1)
}

type Ctx = { onRouteMount: (pathname: string) => void }
const RouteAnnouncerContext = createContext<Ctx | null>(null)

export function RouteAnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  // The pathname present when the app first mounted. The visitor landed there
  // deliberately (direct URL, refresh, back into the tab), so we never steal
  // focus or announce for it — only for navigations they trigger afterwards.
  const initialRef = useRef<string | null>(null)
  const navigatedRef = useRef(false)
  const clearTimer = useRef<number | undefined>(undefined)

  const onRouteMount = useCallback((pathname: string) => {
    if (initialRef.current === null) {
      initialRef.current = pathname
      return
    }
    // StrictMode re-mounts the first page in development; ignore that second
    // mount (still the landing path, no real navigation has happened yet).
    if (!navigatedRef.current && pathname === initialRef.current) return
    navigatedRef.current = true

    // Don't yank focus out of an open overlay (command palette, contact dialog,
    // lightbox). Those surfaces manage their own focus and close on navigate;
    // the announcement below still fires so the change is never silent.
    const overlayOpen = document.querySelector('[aria-modal="true"]')
    if (!overlayOpen) {
      const main = document.getElementById('main-content')
      if (main) {
        try {
          ;(main as HTMLElement).focus({ preventScroll: true })
        } catch {
          main.focus()
        }
      }
    }

    // Clear then set on the next tick so an identical name on a repeat visit
    // still registers as a change the live region will speak.
    const name = pageName(pathname)
    if (clearTimer.current) window.clearTimeout(clearTimer.current)
    setMessage('')
    clearTimer.current = window.setTimeout(() => setMessage(`${EVENT_PREFIX}${name}`), 60)
  }, [])

  useEffect(
    () => () => {
      if (clearTimer.current) window.clearTimeout(clearTimer.current)
    },
    [],
  )

  return (
    <RouteAnnouncerContext.Provider value={{ onRouteMount }}>
      {children}
      <div
        data-route-announcer=""
        aria-live="polite"
        aria-atomic="true"
        role="status"
        className="sr-only"
      >
        {message}
      </div>
    </RouteAnnouncerContext.Provider>
  )
}

// Rendered inside the route-keyed <main>, so it mounts exactly once per
// navigation. On mount it reports the new pathname to the provider, which drives
// the focus move and the announcement. Renders nothing.
export function RouteMountSignal() {
  const ctx = useContext(RouteAnnouncerContext)
  const { pathname } = useLocation()
  useEffect(() => {
    ctx?.onRouteMount(pathname)
    // Intentionally mount-only: the parent <main> is keyed by pathname, so this
    // component is a fresh instance on every navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
