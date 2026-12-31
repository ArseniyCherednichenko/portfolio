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
import { useNavigate } from 'react-router-dom'
import { PROJECTS } from '../data/projects'
import { DISCIPLINES } from '../data/disciplines'
import { NOTES } from '../data/notes'
import { ALL_CONTENT_ENTRIES } from '../data/contents'
// The component catalogue (data/library.ts) is a few hundred rows and the
// single largest data file on the site. It is needed only once the palette is
// open and someone starts typing, so it is loaded on demand (see the open
// effect below) rather than statically imported — which would otherwise pull
// the whole catalogue into the initial bundle that ships on *every* page. The
// type is import-only here, so it is erased at build and carries no weight.
import type { LibraryItem } from '../data/library'
import { fuzzyMatch, toRanges } from '../lib/fuzzy'
import { downloadVCard } from '../lib/vcard'
import { useContact } from './ContactDialog'
import { usePreferences } from './Preferences'
import { useShortcuts } from './Keyboard'
import { useToast } from './Toast'
import { Kbd } from './Kbd'
import { useFocusTrap } from '../hooks/useFocusTrap'

// A site-wide command palette (Cmd/Ctrl+K). Fuzzy-search across pages,
// projects, and quick actions, then jump with the keyboard. Accessible
// (dialog + listbox semantics, focus trap on the input, escape to close)
// and reduced-motion aware.
//
// Search is a subsequence fuzzy match (see ../lib/fuzzy): results rank by how
// well the query hits each command — the letters that matched are highlighted —
// and the last few commands you ran surface as "Recent" when the box is empty,
// remembered across visits in localStorage.

// The whole hand-built component library is searchable too. It doesn't crowd
// the empty-box catalogue — there are a few hundred — but the moment you
// type, every component that is on show somewhere becomes a result that jumps
// to the page (or Playground section) where it lives. The library data is the
// single source of truth, so this can never drift from what /library lists.
type CommandGroup =
  | 'Recent'
  | 'Pages'
  | 'Playground'
  | 'Projects'
  | 'Disciplines'
  | 'Writing'
  | 'Components'
  | 'Actions'

type Command = {
  id: string
  label: string
  group: CommandGroup
  hint?: string
  keywords?: string
  run: () => void
}

// The site's pages, as a single data table — the one place the palette learns
// what pages exist. Each row is a route plus its search metadata (the hint shown
// on the row, and keywords folded into the fuzzy match). Keeping this as data,
// rather than inline command objects buried in a hook, lets the dev-time guard
// in Palette cross-check it against the sitemap index (data/contents, the
// maintained source of truth for what pages exist) so a newly-added page can
// never quietly fall out of reach of Cmd+K again — which is exactly how /stack
// and /states had drifted out of the palette while living in the index.
type PageCommand = { id: string; label: string; hint?: string; keywords?: string; to: string }

const PAGES: PageCommand[] = [
  { id: 'home', label: 'Home', hint: '/', keywords: 'start landing', to: '/' },
  { id: 'start', label: 'Start here', hint: 'where to begin', keywords: 'start here begin guide orientation new first time where to go paths hiring craft quick wander welcome introduction', to: '/start' },
  { id: 'work', label: 'Work', hint: 'all projects', keywords: 'projects portfolio case studies', to: '/work' },
  { id: 'range', label: 'The range', hint: 'disciplines I work across', keywords: 'range disciplines frontend ios backend applied ai motion skills capabilities multi disciplinary full stack breadth', to: '/range' },
  { id: 'stack', label: 'The stack', hint: 'one product in cross-section', keywords: 'stack architecture layers interface client logic api data layer native app backend supabase postgres cross section systems view range anatomy of a product frontend ios one backend two surfaces request trace spine', to: '/stack' },
  { id: 'about', label: 'About', hint: 'story, path', keywords: 'bio story timeline principles', to: '/about' },
  { id: 'journey', label: 'The way here', hint: 'the path, not a resume', keywords: 'journey path way here story arc through line how i got here biography timeline waypoints milestones learning building berlin guided student in the open career trajectory', to: '/journey' },
  { id: 'now', label: 'Now', hint: 'current focus', keywords: 'now current focus building learning today snapshot status', to: '/now' },
  { id: 'status', label: 'Status', hint: 'the live state of things', keywords: 'status live now present berlin time clock nixie word clock presence awake building resting instrument panel dashboard board latest components count pulse heartbeat ticking real time', to: '/status' },
  { id: 'berlin', label: 'From Berlin', hint: 'the place, live', keywords: 'berlin germany location where city home place local time clock sky skyline night day timezone cet from desk map daylight', to: '/berlin' },
  { id: 'uses', label: 'Uses', hint: 'the setup', keywords: 'uses setup gear tools daily drivers desk machine editor terminal browser stack environment what i use dev setup', to: '/uses' },
  { id: 'toolkit', label: 'Toolkit', hint: 'tools and stack', keywords: 'tools stack skills tech react typescript swift supabase', to: '/toolkit' },
  { id: 'playground', label: 'Playground', hint: 'experiments', keywords: 'motion experiments demos', to: '/playground' },
  { id: 'collections', label: 'Collections', hint: 'curated favourites', keywords: 'collections curated favourites favorites picks shortlist taste editor picks best of start here guided tour playground highlights grouped themed what to see first', to: '/collections' },
  { id: 'reel', label: 'The reel', hint: 'a full-screen showreel', keywords: 'reel showreel scenes cinematic full screen motion manifesto craft point of view backdrops sequence', to: '/reel' },
  { id: 'studio', label: 'The studio', hint: 'make a generative poster', keywords: 'studio generative poster art canvas seed motif palette bloom flow rings download png export make create take away shareable seeded random', to: '/studio' },
  { id: 'writing', label: 'Writing', hint: 'notes, in progress', keywords: 'writing notes blog essays journal articles thoughts', to: '/writing' },
  { id: 'reading', label: 'Reading', hint: 'the shelf', keywords: 'reading shelf books reading list influences currents what i read questions themes bookshelf library reads nownownow companion to fill in honest in progress', to: '/reading' },
  { id: 'contact-page', label: 'Contact', hint: 'reach me', keywords: 'contact email hire reach availability', to: '/contact' },
  { id: 'colophon', label: 'Colophon', hint: 'how it is built', keywords: 'colophon stack build source open source craft typography fonts', to: '/colophon' },
  { id: 'thanks', label: 'With thanks', hint: 'the open-source shoulders', keywords: 'thanks credits acknowledgements acknowledgments colophon dependencies open source react router framer motion tailwind vite typescript fraunces inter react bits 21st dev inspiration standing on shoulders libraries licence license', to: '/thanks' },
  { id: 'principles', label: 'Principles', hint: 'the manifesto', keywords: 'principles manifesto beliefs values ethos philosophy how i build craft process convictions statement rules', to: '/principles' },
  { id: 'answers', label: 'Answers', hint: 'questions people ask', keywords: 'answers faq questions about who what ask frequently help', to: '/answers' },
  { id: 'craft', label: 'On motion', hint: 'notes on craft, playable', keywords: 'craft motion animation easing spring stagger reduced motion interactive demos notes principles', to: '/craft' },
  { id: 'anatomy', label: 'Anatomy', hint: 'read the source', keywords: 'anatomy source code read the source component internals verbatim raw real code how it works demo beside code made not assembled open source magnetic tilt reveal counter gradient text specimen dissect under the hood', to: '/anatomy' },
  { id: 'process', label: 'In the making', hint: 'the method, as a loop', keywords: 'process method making how the work gets made loop pipeline understand sketch prototype build refine ship stages steps workflow way of working craft repeatable', to: '/process' },
  { id: 'decisions', label: 'Decisions', hint: 'the trade-offs behind the site', keywords: 'decisions calls trade-offs tradeoffs judgement judgment choices chose over alternative why reason cost forks picked this not that honest craft taste reasoning', to: '/decisions' },
  { id: 'taste', label: 'Taste', hint: 'plain vs considered', keywords: 'taste details polish craft difference plain considered before after care design judgement small moments button empty state number field interface quality', to: '/taste' },
  { id: 'states', label: 'States', hint: 'the states work forgets', keywords: 'states interface ui hover focus press active loading empty error done disabled success specimens micro states edge cases feedback forms buttons fields toggles the states most work forgets afterthought', to: '/states' },
  { id: 'design', label: 'Design language', hint: 'the style guide', keywords: 'design language style guide system palette colours colors tokens type typography fraunces inter scale motion easing swatch hex copy', to: '/design' },
  { id: 'specimen', label: 'Type specimen', hint: 'the type, in your hands', keywords: 'type specimen typography fraunces inter variable font axis weight optical size opsz wght glyphs alphabet scale letters tester', to: '/specimen' },
  { id: 'resume', label: 'Résumé', hint: 'one-page CV, printable', keywords: 'resume cv curriculum vitae print pdf download experience hire', to: '/resume' },
  { id: 'bio', label: 'Bio', hint: 'the short version, copyable', keywords: 'bio biography about short version press kit introduce introduction copy paste blurb byline speaker fast facts who is arseniy', to: '/bio' },
  { id: 'terminal', label: 'Terminal', hint: 'drive the site by typing', keywords: 'terminal shell command line console type cli bash prompt play interactive', to: '/terminal' },
  { id: 'changelog', label: 'Changelog', hint: 'the build log', keywords: 'changelog build log history releases updates commits shipped open source what changed', to: '/changelog' },
  { id: 'contents', label: 'Index', hint: 'every page in one place', keywords: 'index contents sitemap map directory all pages everything table of contents overview', to: '/contents' },
  { id: 'atlas', label: 'Atlas', hint: 'the site as a constellation', keywords: 'atlas map constellation graph network nodes sitemap shape structure visual index force directed stars galaxy overview', to: '/atlas' },
  { id: 'arcade', label: 'The arcade', hint: 'games, built by hand', keywords: 'arcade games play fun simon lights out mastermind minesweeper nonogram tic tac toe slide puzzle 2048 peg solitaire puzzle logic deduction recall built from scratch no engine interactive toys', to: '/arcade' },
  { id: 'wander', label: 'Wander', hint: 'a random page, dealt', keywords: 'wander random shuffle surprise me serendipity discover explore roam lucky dip deck lose the map chance', to: '/wander' },
  { id: 'library', label: 'The library', hint: 'every component, catalogued', keywords: 'library components catalogue catalog gallery parts made by hand ui kit built no template list showcase', to: '/library' },
  { id: 'numbers', label: 'By the numbers', hint: 'the site, counted', keywords: 'numbers stats statistics metrics measured counts data dashboard breakdown charts bars components pages made by hand', to: '/numbers' },
  { id: 'keyboard', label: 'Keyboard', hint: 'the go-chords, playable', keywords: 'keyboard keys shortcuts chords hotkeys map press play typing navigation go to interactive', to: '/keyboard' },
]

// --- Recents: a small most-recently-used list persisted per browser. ---
const RECENT_KEY = 'pf:cmdk:recent'
const RECENT_MAX = 5

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function pushRecent(id: string): string[] {
  const next = [id, ...loadRecent().filter((x) => x !== id)].slice(0, RECENT_MAX)
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable (private mode, blocked) — recents just won't persist */
  }
  return next
}

type Ctx = { open: () => void }
const CommandPaletteContext = createContext<Ctx | null>(null)

export function useCommandPalette() {
  const ctx = useContext(CommandPaletteContext)
  if (!ctx) throw new Error('useCommandPalette must be used within CommandPaletteProvider')
  return ctx
}

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])

  // Global shortcut: Cmd+K / Ctrl+K toggles the palette anywhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const value = useMemo(() => ({ open }), [open])

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
      <Palette open={isOpen} onClose={close} />
    </CommandPaletteContext.Provider>
  )
}

function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const { open: openContact } = useContact()
  const { open: openPrefs } = usePreferences()
  const { openShortcuts } = useShortcuts()
  const { toast } = useToast()
  const reduce = useReducedMotion()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [copied, setCopied] = useState(false)
  const [recent, setRecent] = useState<string[]>([])
  // The component catalogue, loaded on demand the first time the palette opens
  // (see the effect below). Empty until then — pages, projects, disciplines,
  // and actions all search instantly without it; components join the moment the
  // small async chunk resolves, which is well before anyone finishes typing.
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Keep Tab inside the palette and hand focus back to the opener on close. The
  // search field is the landing target; the open effect below also focuses it,
  // so the trap mostly maintains the cycle and the restore.
  useFocusTrap(open, panelRef, { initialFocus: inputRef })

  const go = useCallback(
    (to: string) => {
      onClose()
      navigate(to)
    },
    [navigate, onClose],
  )

  // Run a command and remember it, so the last few surface under "Recent".
  const runCommand = useCallback((c: Command) => {
    setRecent(pushRecent(c.id))
    c.run()
  }, [])

  // Dev-only drift guard. Every page in the sitemap index (data/contents — the
  // maintained source of truth for what pages the site has) should be reachable
  // from the palette; if one isn't, warn loudly in development so the omission
  // is caught at the keyboard, not by a visitor who can't find a page. This is
  // the safety net that would have flagged /stack and /states the day they were
  // added. Stripped from production builds (the branch folds away when DEV).
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const reachable = new Set(PAGES.map((p) => p.to))
    const missing = ALL_CONTENT_ENTRIES.filter((e) => !reachable.has(e.to)).map((e) => e.to)
    if (missing.length) {
      console.warn(
        `[CommandPalette] ${missing.length} page(s) in the sitemap index have no command — unreachable by Cmd+K: ${missing.join(', ')}`,
      )
    }
  }, [])

  const commands = useMemo<Command[]>(() => {
    // Pages come straight from the PAGES data table (the single place the palette
    // learns what pages exist); the run closure is attached here where `go` lives.
    const pages: Command[] = PAGES.map((p) => ({
      id: p.id,
      label: p.label,
      group: 'Pages',
      hint: p.hint,
      keywords: p.keywords,
      run: () => go(p.to),
    }))

    // The Playground's five families, each a jump straight to that section from
    // anywhere on the site. The anchors are stable ids the Playground renders,
    // so these deep links land in the right band and the section reads its own
    // heading in view.
    const sections: Command[] = [
      { id: 'pg-type', label: 'Type & text', group: 'Playground', hint: 'experiments', keywords: 'playground type text letters words headline split blur glitch decode reveal section family', run: () => go('/playground#type') },
      { id: 'pg-cards', label: 'Cards & surfaces', group: 'Playground', hint: 'experiments', keywords: 'playground cards surfaces tilt spotlight glow glass flip fold section family', run: () => go('/playground#cards') },
      { id: 'pg-fields', label: 'Pointer fields', group: 'Playground', hint: 'experiments', keywords: 'playground fields canvas pointer particles dots needles metaballs ribbons section family', run: () => go('/playground#fields') },
      { id: 'pg-scroll', label: 'Scroll-driven', group: 'Playground', hint: 'experiments', keywords: 'playground scroll pin stack draw counter travel section family', run: () => go('/playground#scroll') },
      { id: 'pg-controls', label: 'Navigation & controls', group: 'Playground', hint: 'experiments', keywords: 'playground controls buttons menus switches tabs dock sliders keyboard section family', run: () => go('/playground#controls') },
    ]

    const projects: Command[] = PROJECTS.filter((p) => !p.soon).map((p) => ({
      id: `project-${p.slug}`,
      label: p.title,
      group: 'Projects',
      hint: p.year || undefined,
      keywords: `${p.blurb} ${p.stack.join(' ')} case study`,
      run: () => go(`/work/${p.slug}`),
    }))

    const disciplines: Command[] = DISCIPLINES.map((d) => ({
      id: `discipline-${d.id}`,
      label: d.title,
      group: 'Disciplines',
      hint: d.tag,
      keywords: `range discipline ${d.tag} ${d.lede} ${d.tools.join(' ')}`,
      run: () => go(`/range/${d.id}`),
    }))

    // Published essays jump straight to their detail page — the same deep-link
    // treatment projects and disciplines get. Derived live from NOTES (the one
    // source of truth), filtered to `published` so the palette can never point
    // at a draft that has no page yet; drafts and the index stay reachable via
    // the "Writing" page command above. This is what kept the site's deepest
    // content layer — the writing itself — out of reach of Cmd+K until now.
    const writing: Command[] = NOTES.filter((n) => n.status === 'published').map((n) => ({
      id: `note-${n.slug}`,
      label: n.title,
      group: 'Writing',
      hint: 'essay',
      keywords: `writing essay note article ${n.tag} ${n.summary}`,
      run: () => go(`/writing/${n.slug}`),
    }))

    const actions: Command[] = [
      {
        id: 'contact',
        label: 'Get in touch',
        group: 'Actions',
        hint: 'ways to reach me',
        keywords: 'contact email mail hire message reach work together',
        run: () => {
          onClose()
          openContact()
        },
      },
      {
        id: 'copy-email',
        label: 'Copy email address',
        group: 'Actions',
        keywords: 'clipboard contact mail',
        run: () => {
          navigator.clipboard?.writeText('ars7ars3@gmail.com').catch(() => {})
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1400)
          toast('Email address copied', { tone: 'success' })
        },
      },
      {
        id: 'save-card',
        label: 'Save contact card',
        group: 'Actions',
        hint: '.vcf',
        keywords: 'vcard vcf contact card save download address book phone contacts add me details business card calling card',
        run: () => {
          const ok = downloadVCard()
          toast(
            ok ? 'Contact card saved to your downloads' : 'Could not save the card — email works too',
            { tone: ok ? 'success' : 'error' },
          )
          onClose()
        },
      },
      {
        id: 'surprise',
        label: 'Surprise me',
        group: 'Actions',
        hint: 'jump somewhere random',
        keywords: 'surprise random shuffle wander lucky dip serendipity discover roam anywhere chance',
        run: () => {
          const pool = ALL_CONTENT_ENTRIES.filter((e) => e.to !== '/wander' && e.to !== window.location.pathname)
          const pick = pool[Math.floor(Math.random() * pool.length)]
          if (pick) go(pick.to)
        },
      },
      {
        id: 'preferences',
        label: 'Preferences',
        group: 'Actions',
        hint: 'motion',
        keywords: 'settings motion animation reduce calm accessibility prefers reduced motion tune',
        run: () => {
          onClose()
          openPrefs()
        },
      },
      {
        id: 'shortcuts',
        label: 'Keyboard shortcuts',
        group: 'Actions',
        hint: '?',
        keywords: 'keys hotkeys navigation help cheatsheet chords go to',
        run: () => {
          onClose()
          openShortcuts()
        },
      },
      {
        id: 'github',
        label: 'GitHub',
        group: 'Actions',
        hint: 'source',
        keywords: 'code repository open source',
        run: () => {
          window.open('https://github.com/ArseniyCherednichenko/portfolio', '_blank', 'noopener,noreferrer')
          onClose()
        },
      },
    ]

    return [...pages, ...sections, ...projects, ...disciplines, ...writing, ...actions]
  }, [go, onClose, openContact, openPrefs, openShortcuts, toast])

  // The component library, as commands — one per catalogued component that is
  // on show somewhere, jumping to its home (a page, or a Playground section).
  // These are searchable but deliberately left out of the empty-box catalogue,
  // so typing surfaces the whole hand-built set without flooding the default
  // view with the entire catalogue of rows.
  const componentCommands = useMemo<Command[]>(
    () =>
      libraryItems.filter((item) => item.to).map((item) => ({
        id: `component-${item.name}`,
        label: item.name,
        group: 'Components',
        hint: item.where,
        keywords: `component ${item.tags.join(' ')} ${item.note}`,
        run: () => go(item.to as string),
      })),
    [go, libraryItems],
  )

  // A rendered row: a command plus the label indices to highlight (empty when
  // the match came from keywords rather than the visible label).
  type Row = Command & { indices: number[] }

  // When the box is empty, show the recents first (if any) then the full,
  // grouped catalogue. When there's a query, rank every command by fuzzy score
  // and present one flat, sorted list.
  const { rows, grouped } = useMemo<{ rows: Row[]; grouped: boolean }>(() => {
    const q = query.trim()
    if (!q) {
      // Recents may include a component you jumped to, so resolve ids across
      // both lists — but the empty-box catalogue below stays commands-only, so
      // the hundreds of components never flood the default view.
      const recents: Row[] = recent
        .map((id) => commands.find((c) => c.id === id) ?? componentCommands.find((c) => c.id === id))
        .filter((c): c is Command => Boolean(c))
        .map((c) => ({ ...c, group: 'Recent' as const, indices: [] }))
      const rest: Row[] = commands.map((c) => ({ ...c, indices: [] }))
      return { rows: [...recents, ...rest], grouped: true }
    }

    // Only when there's a query do the ~200 library components join the pool,
    // so they enrich search without swamping the empty-box catalogue.
    const scored = [...commands, ...componentCommands]
      .map((c) => {
        const label = fuzzyMatch(q, c.label)
        const hay = label.matched
          ? label
          : fuzzyMatch(q, `${c.label} ${c.hint ?? ''} ${c.keywords ?? ''} ${c.group}`)
        if (!hay.matched) return null
        // A hit on the visible label always outranks one buried in keywords.
        const score = label.matched ? label.score + 25 : hay.score
        return { cmd: c, score, indices: label.matched ? label.indices : [] }
      })
      .filter((x): x is { cmd: Command; score: number; indices: number[] } => x !== null)
      .sort((a, b) => b.score - a.score)

    return { rows: scored.map((s) => ({ ...s.cmd, indices: s.indices })), grouped: false }
  }, [commands, componentCommands, query, recent])

  const filtered = rows

  // Reset state whenever the palette opens, and focus the input.
  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      setCopied(false)
      setRecent(loadRecent())
      const id = window.setTimeout(() => inputRef.current?.focus(), 10)
      return () => window.clearTimeout(id)
    }
  }, [open])

  // Load the component catalogue the first time the palette opens, then keep it.
  // This is what keeps data/library.ts — the site's largest data file — out of
  // the initial bundle: it ships as its own chunk, fetched only here, only once,
  // and only for the small fraction of visitors who ever open the palette. The
  // fetch finishes long before anyone types, so component search feels instant.
  useEffect(() => {
    if (!open || libraryItems.length) return
    let alive = true
    void import('../data/library').then((m) => {
      if (alive) setLibraryItems(m.ALL_LIBRARY_ITEMS)
    })
    return () => {
      alive = false
    }
  }, [open, libraryItems.length])

  // Keep the active index in range as the filtered list shrinks/grows.
  useEffect(() => {
    setActive((a) => Math.min(a, Math.max(0, filtered.length - 1)))
  }, [filtered.length])

  // Lock body scroll + escape handling while open.
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  // Ensure the active row stays visible while arrowing through results.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (filtered.length ? (a + 1) % filtered.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (filtered.length ? (a - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === 'Home' && filtered.length) {
      // Jump to the first / last result, matching the listbox keyboard pattern
      // the site's other comboboxes (Combobox, Select, TagInput) already honour.
      // The results list is always shown here, so these drive the highlight
      // rather than the text caret — preventDefault keeps the caret still.
      e.preventDefault()
      setActive(0)
    } else if (e.key === 'End' && filtered.length) {
      e.preventDefault()
      setActive(filtered.length - 1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const c = filtered[active]
      if (c) runCommand(c)
    }
  }

  // Render with group separators while preserving the flat index for keyboarding.
  let lastGroup = ''

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[120] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm sm:pt-[18vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.18 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#0E0E0E]/95 shadow-2xl shadow-black/60 outline-none"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4">
              <SearchIcon />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages, components, actions..."
                aria-label="Search commands"
                role="combobox"
                aria-expanded
                aria-autocomplete="list"
                aria-controls="command-list"
                // Canonical ARIA combobox wiring: focus stays in the input while
                // the arrow keys move a virtual selection, so a screen reader is
                // only told which row is active if the input points at it. Without
                // this, arrowing the list is silent to assistive tech. Cleared
                // when there are no matches so it never dangles at a missing id.
                aria-activedescendant={
                  filtered.length && active < filtered.length ? `cmd-opt-${active}` : undefined
                }
                className="w-full bg-transparent py-4 text-[15px] text-white placeholder:text-white/30 focus:outline-none"
              />
              <Kbd size="sm" tone="muted" live="Escape" className="hidden sm:inline-flex">
                esc
              </Kbd>
            </div>

            <div
              ref={listRef}
              id="command-list"
              role="listbox"
              aria-label="Commands"
              className="max-h-[min(60vh,360px)] overflow-y-auto p-2"
            >
              {filtered.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-white/40">No matches for "{query}".</p>
              )}
              {filtered.map((c, i) => {
                const showGroup = grouped && c.group !== lastGroup
                lastGroup = c.group
                const isActive = i === active
                const isCopied = c.id === 'copy-email' && copied
                return (
                  <div key={`${c.group}-${c.id}`}>
                    {showGroup && (
                      <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-white/30">
                        {c.group}
                      </p>
                    )}
                    <button
                      type="button"
                      id={`cmd-opt-${i}`}
                      data-index={i}
                      role="option"
                      aria-selected={isActive}
                      onClick={() => runCommand(c)}
                      onMouseMove={() => setActive(i)}
                      className={`relative flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        isActive ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={reduce ? undefined : 'cmd-active'}
                          className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-[#DCF87C]"
                          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        />
                      )}
                      <span className={`min-w-0 truncate text-sm ${isActive ? 'text-white' : 'text-white/75'}`}>
                        {isCopied ? 'Copied to clipboard' : <Highlight text={c.label} indices={c.indices} />}
                      </span>
                      <span className="flex shrink-0 items-center gap-2.5">
                        {/* When ranking a flat search list, name each row's group
                            so the context isn't lost with the headers gone. */}
                        {!grouped && (
                          <span className="hidden text-[10px] uppercase tracking-wider text-white/25 sm:inline">
                            {c.group}
                          </span>
                        )}
                        {c.hint && <span className="text-xs text-white/30">{c.hint}</span>}
                      </span>
                    </button>
                  </div>
                )
              })}
            </div>

            <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-[11px] text-white/30">
              <span className="flex items-center gap-1.5">
                <Kbd size="sm" tone="muted" live="arrowup">up</Kbd>
                <Kbd size="sm" tone="muted" live="arrowdown">down</Kbd>
                navigate
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd size="sm" tone="muted" live="enter">enter</Kbd>
                select
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Render `text` with the fuzzy-matched character ranges lit in the accent.
function Highlight({ text, indices }: { text: string; indices: number[] }) {
  if (indices.length === 0) return <>{text}</>
  const ranges = toRanges(indices)
  const parts: ReactNode[] = []
  let cursor = 0
  ranges.forEach(([start, end], r) => {
    if (start > cursor) parts.push(<span key={`p${r}`}>{text.slice(cursor, start)}</span>)
    parts.push(
      <span key={`m${r}`} className="text-[#DCF87C]">
        {text.slice(start, end)}
      </span>,
    )
    cursor = end
  })
  if (cursor < text.length) parts.push(<span key="rest">{text.slice(cursor)}</span>)
  return <>{parts}</>
}

function SearchIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-white/40"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3-3" />
    </svg>
  )
}
