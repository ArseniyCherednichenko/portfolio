import { Suspense, useEffect } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useLocation, useOutlet } from 'react-router-dom'
import { Aurora } from './Aurora'
import { RouteFallback } from './RouteFallback'
import { Nav } from './Nav'
import { CommandPaletteProvider } from './CommandPalette'
import { ContactProvider } from './ContactDialog'
import { KeyboardProvider } from './Keyboard'
import { ToastProvider } from './Toast'
import { PreferencesProvider } from './Preferences'
import { RouteAnnouncerProvider, RouteMountSignal } from './RouteAnnouncer'
import { ScrollProgress } from './ScrollProgress'
import { BackToTop } from './BackToTop'
import { Cursor } from './Cursor'
import { ClickSpark } from './ClickSpark'
import { Grain } from './Grain'
import { Preloader } from './Preloader'
import { SiteFooter } from './SiteFooter'
import { SkipLink } from './SkipLink'
import { StructuredData } from './StructuredData'

const PAGE_EASE = [0.16, 1, 0.3, 1] as const

// The route transition, as named variants so the reduced-motion branch is a
// first-class alternative rather than an afterthought. The full motion path is
// a brief rise into place on enter and a small lift away on exit; the reduced
// path is a plain opacity crossfade with NO translate — honouring a reader's
// stated preference the same way every other always-on chrome component on the
// site already does.
//
// Timing is deliberately asymmetric. AnimatePresence runs mode="wait", so a
// navigation costs exit + enter back to back; a symmetric 0.4s each made every
// page change feel like it stalled for the better part of a second before the
// new content showed. So the exit is clipped to a quick 0.22s lift-away on an
// ease-in (the old page gets out of the way fast, which also shrinks the window
// where it sits scrolled to top mid-exit), and the enter keeps an unhurried
// 0.42s rise on the signature ease-out curve so arriving still feels composed.
const pageVariants = {
  initial: { opacity: 0, y: 14 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.42, ease: PAGE_EASE } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.22, ease: 'easeIn' as const } },
}

const reducedVariants = {
  initial: { opacity: 0 },
  enter: { opacity: 1, transition: { duration: 0.2, ease: 'linear' as const } },
  exit: { opacity: 0, transition: { duration: 0.12, ease: 'linear' as const } },
}

// On every navigation: scroll to a hash target if present, else to the top.
// Anchors (e.g. /#work, /playground#type) work from any page. The subtlety is
// that most routes are code-split, so the target section isn't in the DOM the
// instant the URL changes — the chunk still has to load and paint. A one-shot
// querySelector therefore missed cross-page anchors and fell back to the top
// (the Home -> Playground family links were quietly broken this way). So we
// poll across a bounded window of animation frames until the target appears,
// then scroll to it; smoothly, or instantly under reduced motion.
const ANCHOR_TIMEOUT = 1600 // ms — long enough for a heavy lazy chunk to paint

function ScrollManager() {
  const { pathname, hash } = useLocation()
  const reduce = useReducedMotion()
  useEffect(() => {
    // A plain page change (no hash) resets to the top immediately.
    if (!hash) {
      window.scrollTo({ top: 0 })
      return
    }
    let raf = 0
    const start = performance.now()
    const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth'
    const tryScroll = () => {
      let el: Element | null = null
      try {
        el = document.querySelector(hash)
      } catch {
        el = null // a hash that isn't a valid CSS selector — nothing to target
      }
      if (el) {
        el.scrollIntoView({ behavior, block: 'start' })
        return
      }
      if (performance.now() - start < ANCHOR_TIMEOUT) {
        raf = requestAnimationFrame(tryScroll)
      } else {
        // The anchor never rendered — land at the top rather than leaving the
        // reader stranded at a stale scroll position from the previous page.
        window.scrollTo({ top: 0 })
      }
    }
    raf = requestAnimationFrame(tryScroll)
    return () => cancelAnimationFrame(raf)
  }, [pathname, hash, reduce])
  return null
}

export function Layout() {
  const location = useLocation()
  const reduce = useReducedMotion()
  // Capture the outlet so AnimatePresence can keep the exiting page mounted
  // through its exit animation while the new one enters.
  const outlet = useOutlet()
  return (
    <PreferencesProvider>
    <ToastProvider>
      <ContactProvider>
      <KeyboardProvider>
        <CommandPaletteProvider>
        <RouteAnnouncerProvider>
        <div id="top" className="relative min-h-screen bg-[#0A0A0A] text-white">
          {/* First focusable element on the page — a keyboard jump past the
              chrome, straight to the content. */}
          <SkipLink />
          {/* Machine-readable identity (JSON-LD) for search and social crawlers. */}
          <StructuredData />
          <Aurora />
          <ScrollProgress />
          <ScrollManager />
          <Nav />
          <AnimatePresence mode="wait" initial={false}>
            <motion.main
              key={location.pathname}
              id="main-content"
              tabIndex={-1}
              className="outline-none"
              variants={reduce ? reducedVariants : pageVariants}
              initial="initial"
              animate="enter"
              exit="exit"
            >
              {/* Mount-only signal that moves focus to this fresh <main> and
                  announces the new page to assistive tech on every navigation. */}
              <RouteMountSignal />
              {/* Lazy route chunks stream in here; the branded fallback shows
                  only if a page's code hasn't loaded yet (Home is eager, so the
                  landing never flashes it). The boundary lives inside the
                  animated container so page transitions still play. */}
              <Suspense fallback={<RouteFallback />}>{outlet}</Suspense>
            </motion.main>
          </AnimatePresence>
          <SiteFooter />
          {/* Editorial film grain over the whole page — a fine, filmic texture
              that gives the dark theme a printed feel. Above content, below the
              nav/overlays/cursor; pointer-events: none, so it never interferes.
              Held to a single still frame under reduced motion. */}
          <Grain fixed className="z-[40]" />
          <BackToTop />
          <Cursor />
          <ClickSpark />
          <Preloader />
        </div>
        </RouteAnnouncerProvider>
        </CommandPaletteProvider>
      </KeyboardProvider>
      </ContactProvider>
    </ToastProvider>
    </PreferencesProvider>
  )
}
