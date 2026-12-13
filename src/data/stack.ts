// Single source of truth for the /stack page — the product seen as a
// cross-section, from the surface a person touches down to the data it rests
// on, and across to the native app that shares the same foundation.
//
// WHY THIS PAGE EXISTS: the site keeps saying the range is the point, not any
// one product (see /range for the disciplines, /principles #03 "Own the whole
// stack"). This page is the systems view of that same claim — not a list of
// disciplines and not an inventory of tools (that is /toolkit), but the honest
// shape of a product held end to end by one pair of hands. It de-centres Guided
// by making the transferable thing visible: the architecture, not the brand.
//
// HONESTY: every layer is a real part of how the work is actually built, and
// every technology named is one Arseniy genuinely reaches for (cross-checked
// against data/disciplines.ts and data/toolkit.ts). The "what I do here" lines
// are truthful accounts of the work — no invented metrics, no clients, no
// results that do not already hold elsewhere on the site. Native is shown as a
// second surface on the shared backend because that is exactly how the Guided
// web and iOS apps relate: one source of truth, two ways in.

export interface StackLayer {
  /** Stable id for the deep-link anchor and selection state. */
  id: string
  /** Two-digit marker shown on the slab, counting down from the surface. */
  index: string
  /** The layer's name, e.g. "Interface". */
  name: string
  /** A short role label, e.g. "The surface". */
  tag: string
  /** One honest line framing what this layer is. */
  lede: string
  /** An honest paragraph on what the work looks like at this depth. */
  body: string
  /** Truthful, concrete things done at this layer — no metrics. */
  does: readonly string[]
  /** The real technologies that live here. */
  tech: readonly string[]
  /** A per-layer accent, borrowed from the matching discipline so the two
   * readings of the work stay visually coherent. The house lime stays the site
   * accent; these only tint a layer's own slab. */
  accent: string
  /** Where to see this layer holding up elsewhere on the site. Real routes. */
  evidence?: { readonly label: string; readonly to: string }
  /** A layer set apart from the main spine — the native surface branches off
   * the shared backend rather than stacking on top of the web. */
  branch?: boolean
}

// Ordered surface-first: the part a person touches sits at the top, the data it
// all rests on at the bottom, and the native app branches off the shared
// backend. Reading top to bottom is reading from what you see to what holds it
// up.
export const STACK_LAYERS: readonly StackLayer[] = [
  {
    id: 'interface',
    index: '05',
    name: 'Interface',
    tag: 'The surface',
    lede: 'The part a person actually reaches for.',
    body:
      'React and TypeScript, held to a high bar for how it feels rather than only how it looks. Composable components, strict types, and motion that earns its place instead of decorating. Most of what ships is the surface someone touches, so the states nobody documents — the empty, the loading, the just-tapped — are where the care goes.',
    does: [
      'Component-driven React, in strict TypeScript',
      'Accessible, keyboard-first interactions',
      'Motion that always respects reduced-motion',
      'The empty, loading, and pressed states, sweated',
    ],
    tech: ['React', 'TypeScript', 'Tailwind', 'Framer Motion'],
    accent: '#DCF87C',
    evidence: { label: 'See the Playground', to: '/playground' },
  },
  {
    id: 'logic',
    index: '04',
    name: 'Client logic',
    tag: 'The reasoning',
    lede: 'What the screen knows, and how you move through it.',
    body:
      'The browser-side reasoning under the surface: component state kept honest, routing that is deep-linkable so every page is a real address, and chunks that load only when they are needed. This is the layer that decides what to show and when, and keeps the URL telling the truth about where you are.',
    does: [
      'State modelled so the UI can never lie about it',
      'Deep-linkable, code-split client routing',
      'The URL as a source of truth worth sharing',
      'Lazy loading, so first paint stays lean',
    ],
    tech: ['React Router', 'TypeScript', 'Vite'],
    accent: '#FF9FB2',
    evidence: { label: 'How it is built', to: '/colophon' },
  },
  {
    id: 'api',
    index: '03',
    name: 'API and auth',
    tag: 'The contract',
    lede: 'The agreement between the surface and the store.',
    body:
      'The boundary where a request becomes a trusted answer: authentication, row-level access, and the shape of the data moving across it. The work here is about trust — who may read what, and making sure the web and the native app are asking the same backend the same questions.',
    does: [
      'Authentication and row-level access',
      'One backend answering web and native alike',
      'Permissions that hold under real use',
      'Designing for the state you cannot see',
    ],
    tech: ['Supabase', 'TypeScript'],
    accent: '#7EE0C8',
    evidence: { label: 'The range', to: '/range' },
  },
  {
    id: 'data',
    index: '02',
    name: 'Data',
    tag: 'The foundation',
    lede: 'The single source of truth it all rests on.',
    body:
      'The relational model underneath the product. Invisible when it goes well: web and native reading the same truth, a schema that still makes sense six months on, migrations that do not fight you. Not glamorous, but the difference between a demo and something people can actually rely on.',
    does: [
      'A relational model that keeps surfaces in sync',
      'A schema built to age without a rewrite',
      'One source of truth for every client',
      'The quiet layer that keeps it all honest',
    ],
    tech: ['PostgreSQL', 'Supabase'],
    accent: '#5BC9AE',
    evidence: { label: 'The full toolkit', to: '/toolkit' },
  },
  {
    id: 'native',
    index: '01',
    name: 'Native iOS',
    tag: 'The second surface',
    lede: 'The same product, at home on the phone.',
    body:
      'A SwiftUI app that branches off the same backend the web reads, so the two never drift on what a person sees. Learned properly rather than ported from web habits — the layout system, the gesture model, and the small platform conventions you only notice when they are missing. A second door onto one shared foundation.',
    does: [
      'SwiftUI layout, navigation, and gestures',
      'A native app on the backend the web shares',
      'Platform conventions honoured, not approximated',
      'Getting fluent in what makes it feel at home',
    ],
    tech: ['SwiftUI', 'Swift', 'Supabase'],
    accent: '#8CC2FF',
    evidence: { label: 'Read about Guided', to: '/work/guided' },
    branch: true,
  },
] as const

/** How many layers the cross-section has — for the little "N layers, one pair
 * of hands" line on the page. */
export const STACK_LAYER_COUNT = STACK_LAYERS.length

// ─────────────────────────────────────────────────────────────────────────────
// THE TRACE: a single request, followed end to end.
//
// The cross-section above is the still anatomy; this is the same stack with the
// blood moving. A real read request starts at the surface a person touches,
// descends through each layer to the data, turns around once at the foundation,
// and the answer rises back up the same spine. Following it hop by hop is the
// most literal possible argument for why owning the whole stack matters: the
// seams only stay invisible because one pair of hands shaped every handoff.
//
// HONESTY: every hop is a truthful account of how this kind of product actually
// works — React/SwiftUI on the surface, a deep-linkable route, a Supabase
// session with a row-level policy, Postgres reading (not inventing) the row,
// and an optimistic client reconciling the real answer. No metric, no latency
// number, no invented endpoint. The point the page keeps making — one backend,
// two surfaces — is made STRUCTURALLY here: the web and native traces differ
// ONLY at the endpoints; the contract and data hops are the exact same objects
// in both, so the shared middle is shared in the data too, not just the copy.

export type TracePhase = 'down' | 'turn' | 'up'

export interface TraceHop {
  /** Matches a StackLayer id, so the hop borrows that layer's name + accent. */
  layerId: string
  /** Descending to the data, turning at the foundation, or rising back up. */
  phase: TracePhase
  /** A short step name, e.g. "The request crosses the contract". */
  label: string
  /** One honest line on what happens at this hop. No metrics. */
  detail: string
}

// The contract and data hops — identical for every surface, because there is
// only ever one backend. Defined once and spread into each surface's trace so
// the shared middle is literally shared, not copied.
const CONTRACT_DOWN: TraceHop = {
  layerId: 'api',
  phase: 'down',
  label: 'The request crosses the contract',
  detail:
    'Supabase attaches the signed-in session, and a row-level policy decides — per row, not per page — whether this person is even allowed to ask.',
}

const DATA_TURN: TraceHop = {
  layerId: 'data',
  phase: 'turn',
  label: 'Postgres answers once',
  detail:
    'The query runs against the one relational model every surface shares. The row is read, never invented — this is the single source of truth the whole product rests on.',
}

const CONTRACT_UP: TraceHop = {
  layerId: 'api',
  phase: 'up',
  label: 'Only the cleared rows come back',
  detail:
    'The contract returns exactly what the policy allowed, in the shape that was asked for. Nothing the person may not see ever leaves the boundary.',
}

export interface TraceSurface {
  /** Stable id for the toggle and selection state. */
  id: 'web' | 'native'
  /** The label on the surface toggle. */
  name: string
  /** One line framing what this surface is, shown under the toggle. */
  note: string
  /** The round trip, surface-first: down to the data, turn, back up. */
  hops: readonly TraceHop[]
}

// Two surfaces, one spine. The web trace runs through the client-logic layer
// (routing, state); the native trace reaches the shared backend through its own
// surface. The api + data hops are the SAME three objects in both.
export const STACK_TRACE: readonly TraceSurface[] = [
  {
    id: 'web',
    name: 'Web',
    note: 'React on the surface, a deep-linkable route underneath.',
    hops: [
      {
        layerId: 'interface',
        phase: 'down',
        label: 'You touch the surface',
        detail:
          'React captures the interaction and shows an optimistic, loading state at once — the surface never freezes while it waits for an answer.',
      },
      {
        layerId: 'logic',
        phase: 'down',
        label: 'The client decides what it needs',
        detail:
          'React Router has already resolved the URL to a real address, so the client knows exactly which slice of data this view is asking for.',
      },
      CONTRACT_DOWN,
      DATA_TURN,
      CONTRACT_UP,
      {
        layerId: 'logic',
        phase: 'up',
        label: 'The client reconciles',
        detail:
          'The real answer replaces the optimistic guess. If they disagree, the UI corrects itself rather than holding a comfortable lie.',
      },
      {
        layerId: 'interface',
        phase: 'up',
        label: 'The surface tells the truth',
        detail:
          'The loading state resolves into the real content. What you see now matches the store exactly — the round trip is closed.',
      },
    ],
  },
  {
    id: 'native',
    name: 'Native iOS',
    note: 'A SwiftUI surface onto the exact same backend.',
    hops: [
      {
        layerId: 'native',
        phase: 'down',
        label: 'You touch the phone',
        detail:
          'SwiftUI captures the gesture and shows its own optimistic, loading state — a second surface, with the same refusal to freeze while it waits.',
      },
      CONTRACT_DOWN,
      DATA_TURN,
      CONTRACT_UP,
      {
        layerId: 'native',
        phase: 'up',
        label: 'The phone shows the same truth',
        detail:
          'The SwiftUI view settles from the very answer the web received. The two surfaces never drift, because they just read one backend — that is the whole point.',
      },
    ],
  },
] as const
