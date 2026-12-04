import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useCommandPalette } from './CommandPalette'
import { useContact } from './ContactDialog'
import { usePreferences } from './Preferences'
import { MobileMenu } from './MobileMenu'
import { NavMenu } from './NavMenu'
import { Tooltip } from './Tooltip'
import { Kbd } from './Kbd'

// Floating translucent nav. Work, About, Toolkit, and Playground are real page
// links; Explore (NavMenu) unfolds the rest of the site.
const PAGES: ReadonlyArray<readonly [string, string]> = [
  ['Work', '/work'],
  ['About', '/about'],
  ['Toolkit', '/toolkit'],
  ['Playground', '/playground'],
]

// A route counts as "under" a top-level link when it is the link itself or a
// child of it (/work and /work/:slug both light the Work tab).
function matches(pathname: string, to: string): boolean {
  return pathname === to || pathname.startsWith(`${to}/`)
}

// The primary desktop links with one shared sliding indicator. A single lime
// pill rides behind the *focused* link — whichever is hovered, or the active
// route when nothing is hovered — and springs between them via `layoutId`, the
// same shared-element move the Explore panel uses on its rows. It fades out
// entirely on pages reached only through Explore, so it never lies about where
// you are. Reduced motion keeps the pill but snaps it with no slide.
function PrimaryLinks() {
  const reduce = useReducedMotion() ?? false
  const { pathname } = useLocation()
  const [hovered, setHovered] = useState<string | null>(null)

  const activeTo = PAGES.find(([, to]) => matches(pathname, to))?.[1] ?? null
  // Hover wins over the active route, so the pill tracks the cursor and settles
  // back onto the current page when the cursor leaves the group.
  const marked = hovered ?? activeTo

  return (
    <div
      className="relative hidden items-center sm:flex"
      onMouseLeave={() => setHovered(null)}
    >
      {PAGES.map(([label, to]) => {
        const isActive = activeTo === to
        const isMarked = marked === to
        return (
          <div key={to} className="relative">
            <AnimatePresence>
              {isMarked && (
                <motion.span
                  layoutId="nav-primary-indicator"
                  aria-hidden
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 34, opacity: { duration: 0.18 } }
                  }
                  className="absolute inset-0 -z-10 rounded-full border border-[#DCF87C]/25 bg-white/[0.06]"
                />
              )}
            </AnimatePresence>
            <NavLink
              to={to}
              onMouseEnter={() => setHovered(to)}
              onFocus={() => setHovered(to)}
              onBlur={() => setHovered(null)}
              className={`relative block rounded-full px-3.5 py-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#DCF87C]/50 ${
                isActive ? 'text-[#DCF87C]' : 'text-white/60 hover:text-white'
              }`}
            >
              {label}
            </NavLink>
          </div>
        )
      })}
      <div className="pl-1.5">
        <NavMenu />
      </div>
    </div>
  )
}

// Tracks whether the page has scrolled past the hero lip, so the floating pill
// can firm up — deeper glass, a hairline brighter, a soft lift — as content
// slides under it. Purely cosmetic; the nav works identically either way.
function useScrolled(threshold = 10): boolean {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])
  return scrolled
}

export function Nav() {
  const { open } = useCommandPalette()
  const { open: openContact } = useContact()
  const { open: openPrefs } = usePreferences()
  const scrolled = useScrolled()
  // Show the platform-correct modifier glyph in the search hint.
  const [mod, setMod] = useState('Ctrl')
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setMod('⌘')
  }, [])

  return (
    <nav
      className={`fixed inset-x-0 top-4 z-50 mx-auto flex w-[min(94%,820px)] items-center justify-between rounded-full border px-5 py-3 backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300 ${
        scrolled
          ? 'border-white/15 bg-black/60 shadow-lg shadow-black/40'
          : 'border-white/10 bg-black/40 shadow-none'
      }`}
    >
      <Tooltip content="Back to home" placement="bottom">
        <Link
          to="/"
          aria-label="Arseniy Cherednichenko — home"
          className="text-lg font-bold tracking-tight"
        >
          AC
        </Link>
      </Tooltip>
      <PrimaryLinks />
      <div className="flex items-center gap-2">
        <Tooltip content={`Search & jump anywhere · ${mod} K`} placement="bottom">
          <button
            type="button"
            onClick={open}
            aria-label="Open command palette"
            className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-white/50 transition hover:border-white/20 hover:text-white/80 sm:flex"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3-3" />
            </svg>
            <span className="hidden items-center gap-1 sm:inline-flex">
              <Kbd size="sm" tone="muted" live={mod === '⌘' ? 'meta' : 'control'}>
                {mod}
              </Kbd>
              <Kbd size="sm" tone="muted" live="k">
                K
              </Kbd>
            </span>
          </button>
        </Tooltip>
        <Tooltip content="Preferences — tune the motion" placement="bottom">
          <button
            type="button"
            onClick={openPrefs}
            aria-label="Open preferences"
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/50 transition hover:border-white/20 hover:text-white/80 sm:flex"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <line x1="4" y1="6" x2="20" y2="6" />
              <circle cx="9" cy="6" r="2.4" fill="#0A0A0A" />
              <line x1="4" y1="14" x2="20" y2="14" />
              <circle cx="15" cy="14" r="2.4" fill="#0A0A0A" />
            </svg>
          </button>
        </Tooltip>
        <Tooltip content="Email, GitHub, and more" placement="bottom">
          <button
            type="button"
            onClick={openContact}
            className="rounded-full bg-[#DCF87C] px-4 py-1.5 text-sm font-semibold text-black transition hover:brightness-105"
          >
            Get in touch
          </button>
        </Tooltip>
        <MobileMenu />
      </div>
    </nav>
  )
}
