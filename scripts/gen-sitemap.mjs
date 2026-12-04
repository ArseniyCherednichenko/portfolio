// Generates dist/sitemap.xml after a build — and appends an absolute Sitemap:
// line to dist/robots.txt — but only when the deploy origin is actually known.
//
// The site deliberately never hard-codes its domain: the Open Graph image is a
// relative URL and StructuredData resolves the origin live at runtime, so the
// build stays correct on whatever host it lands on. A sitemap can't do that —
// the spec requires absolute <loc> URLs — so rather than bake in a guessed
// domain (worse than no sitemap), this reads the origin from the environment
// and, if none is set, writes nothing and leaves the permissive baseline
// robots.txt untouched. On Vercel, VERCEL_PROJECT_PRODUCTION_URL is set at build
// time; any host can also set SITE_URL explicitly.
//
// Zero dependencies, and bulletproof by design: it must never fail a deploy, so
// everything is wrapped and it always exits 0.
//
// ROUTES ARE DERIVED, NOT HAND-LISTED. A hand-maintained list drifted — six real
// pages and every published essay were silently missing from the sitemap, so
// crawlers never found Arseniy's writing or half the newer pages. To make that
// impossible going forward, this reads the site's own single sources of truth
// and derives the full route set from them:
//   • src/data/contents.ts   — every static page (the canonical /contents index,
//                               already kept in step with the router by hand)
//   • src/data/notes.ts       — the /writing/:slug essays that are `published`
//                               (each with its real publish date as <lastmod>)
//   • src/data/projects.ts    — the /work/:slug case studies that are real
//                               (not the "more soon" placeholder)
//   • src/data/disciplines.ts — the /range/:id discipline pages
// Parsing is plain, tolerant regex over the source text (no TS loader needed);
// if a source can't be read the script degrades to whatever it could derive and
// still never fails the build.

import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const DIST = join(ROOT, 'dist')
const DATA = join(ROOT, 'src', 'data')

const today = () => new Date().toISOString().slice(0, 10)

// Read a data source as text; missing or unreadable files degrade to '' so the
// derivation simply yields less rather than throwing.
function readData(file) {
  try {
    return readFileSync(join(DATA, file), 'utf8')
  } catch {
    return ''
  }
}

// Every clean page path from the /contents index — the canonical set of static
// pages the site already keeps in sync with the router. Any #hash or ?query is
// dropped (a sitemap lists pages, not states) and the list is de-duplicated.
function derivePages(src) {
  const set = new Set()
  const re = /to:\s*'(\/[^']*)'/g
  let m
  while ((m = re.exec(src))) {
    let p = m[1].split('#')[0].split('?')[0]
    if (p.length > 1) p = p.replace(/\/+$/, '') // trim trailing slash, keep "/"
    set.add(p || '/')
  }
  return [...set]
}

// Split a `export const NAME = [ ... ]` body into one text segment per entry,
// keyed from each quoted `slug:` so per-entry fields (status, date, soon) can be
// read from the right block. Anchoring on `export const NAME` skips the
// interface declarations and the file's prose comments above it.
function entriesBySlug(src, exportName) {
  const start = src.indexOf(`export const ${exportName}`)
  const body = start >= 0 ? src.slice(start) : src
  const re = /slug:\s*'([^']+)'/g
  const marks = []
  let m
  while ((m = re.exec(body))) marks.push({ slug: m[1], index: m.index })
  return marks.map((mark, i) => ({
    slug: mark.slug,
    seg: body.slice(mark.index, i + 1 < marks.length ? marks[i + 1].index : undefined),
  }))
}

// Published essays → { path, lastmod }, lastmod being the note's real ISO date
// when present so a crawler sees when a piece actually went up, not the deploy
// day. Planned notes (no page yet) are excluded, so the sitemap never points at
// a 404.
function deriveWriting(src) {
  return entriesBySlug(src, 'NOTES')
    .filter((e) => /status:\s*'published'/.test(e.seg))
    .map((e) => {
      const date = (e.seg.match(/date:\s*'(\d{4}-\d{2}-\d{2})'/) || [])[1]
      return { path: `/writing/${e.slug}`, lastmod: date || today() }
    })
}

// Real case studies → /work/:slug, dropping any placeholder entry (`soon: true`),
// which has no case-study page of its own.
function deriveWork(src) {
  return entriesBySlug(src, 'PROJECTS')
    .filter((e) => !/soon:\s*true/.test(e.seg))
    .map((e) => `/work/${e.slug}`)
}

// The five discipline deep pages → /range/:id, from the DISCIPLINES array.
function deriveDisciplines(src) {
  const start = src.indexOf('export const DISCIPLINES')
  const body = start >= 0 ? src.slice(start) : src
  const ids = []
  const re = /id:\s*'([^']+)'/g
  let m
  while ((m = re.exec(body))) ids.push(`/range/${m[1]}`)
  return ids
}

// Pages that genuinely move often get a daily hint; the rest, weekly.
const DAILY = new Set(['/', '/now', '/status', '/changelog', '/playground', '/library', '/numbers'])

function normalizeOrigin(raw) {
  if (!raw) return ''
  let origin = String(raw).trim()
  if (!origin) return ''
  // Vercel hands over a bare host (no scheme); add https if it's missing.
  if (!/^https?:\/\//i.test(origin)) origin = `https://${origin}`
  // Drop any trailing slash so joins don't double up.
  return origin.replace(/\/+$/, '')
}

function xmlEscape(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function urlEntry(origin, path, lastmod) {
  const loc = xmlEscape(origin + (path === '/' ? '/' : path))
  const changefreq = DAILY.has(path) ? 'daily' : 'weekly'
  const priority = path === '/' ? '1.0' : path.includes('/', 1) ? '0.6' : '0.7'
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
}

function main() {
  const origin = normalizeOrigin(process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL)
  if (!origin) {
    console.log('[sitemap] No SITE_URL / VERCEL_PROJECT_PRODUCTION_URL set — skipping sitemap (origin is never hard-coded).')
    return
  }
  if (!existsSync(DIST)) {
    console.log('[sitemap] No dist/ directory — run after the build. Skipping.')
    return
  }

  const now = today()
  const pages = derivePages(readData('contents.ts'))

  // Defensive: if the canonical page index could not be parsed, do not write a
  // half-empty sitemap — a missing one is better than a misleading one.
  if (pages.length === 0) {
    console.warn('[sitemap] Could not derive any pages from contents.ts — skipping rather than emit an empty sitemap.')
    return
  }

  const writing = deriveWriting(readData('notes.ts'))
  const work = deriveWork(readData('projects.ts'))
  const disciplines = deriveDisciplines(readData('disciplines.ts'))

  // A page may already appear in both the contents index and a derived detail
  // set in theory; de-duplicate by path, letting an explicit writing lastmod win.
  const byPath = new Map()
  for (const p of pages) if (!byPath.has(p)) byPath.set(p, now)
  for (const p of work) if (!byPath.has(p)) byPath.set(p, now)
  for (const p of disciplines) if (!byPath.has(p)) byPath.set(p, now)
  for (const w of writing) byPath.set(w.path, w.lastmod)

  const urls = [...byPath.entries()].map(([path, lastmod]) => urlEntry(origin, path, lastmod)).join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  writeFileSync(join(DIST, 'sitemap.xml'), xml, 'utf8')

  // Append an absolute Sitemap: line to the deployed robots.txt so crawlers find
  // it without Search Console. The baseline public/robots.txt (already copied to
  // dist/) stays valid on hosts with no origin; here we enrich the real deploy.
  const robotsPath = join(DIST, 'robots.txt')
  try {
    let robots = existsSync(robotsPath) ? readFileSync(robotsPath, 'utf8') : 'User-agent: *\nAllow: /\n'
    if (!/^Sitemap:/im.test(robots)) {
      if (!robots.endsWith('\n')) robots += '\n'
      robots += `\nSitemap: ${origin}/sitemap.xml\n`
      writeFileSync(robotsPath, robots, 'utf8')
    }
  } catch {
    /* robots enrichment is best-effort — never fail the build over it */
  }

  console.log(
    `[sitemap] Wrote ${byPath.size} URLs to dist/sitemap.xml for ${origin} ` +
      `(${pages.length} pages, ${writing.length} essays, ${work.length} case studies, ${disciplines.length} disciplines).`,
  )
}

try {
  main()
} catch (err) {
  // Never fail a deploy over the sitemap.
  console.warn('[sitemap] Skipped after an error:', err && err.message ? err.message : err)
}
process.exit(0)
