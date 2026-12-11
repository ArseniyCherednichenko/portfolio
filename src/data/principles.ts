// Single source of truth for the /principles page — the working beliefs behind
// everything on this site. This is the manifesto version of what About states
// as prose, the Home "Ethos" section says in one line, and the Craft notes
// demonstrate in motion: a small, ordered set of principles Arseniy actually
// builds by.
//
// HONESTY: every line here is a belief already lived out elsewhere on the site,
// not an aspiration invented for a poster. Each principle links to a real route
// where you can see it holding up in the actual work — no invented proof. Keep
// the copy first-person and plain; a manifesto earns nothing by inflating.

export interface Principle {
  /** Two-digit marker shown large on the spine, e.g. "01". */
  n: string
  /** Stable id for the deep-link anchor and the running count. */
  id: string
  /** The credo — a short imperative that could stand alone on a wall. */
  title: string
  /** One crisp line stating the belief. */
  lede: string
  /** An honest paragraph on what it means in the actual work. */
  body: string
  /** Where to see it holding up on the site. `to` is a real in-app route. */
  evidence: { label: string; to: string }
  /**
   * The honest pull against this belief — the real force that makes it
   * expensive to keep. A principle only counts if you hold it when it costs
   * something, so naming the cost is part of stating it truthfully.
   */
  pull: string
  /** How I hold it anyway when the pull is real — the resolution, in my voice. */
  hold: string
}

// Ordered the way the work actually moves — from deciding what to build, through
// how it gets made, to how it ships and stays honest. Eight beliefs, each one
// already visible somewhere on this site.
export const PRINCIPLES: readonly Principle[] = [
  {
    n: '01',
    id: 'problem',
    title: 'Start with the problem.',
    lede: 'The interface is the last thing to decide, not the first.',
    body: 'Before a single screen, I get clear on what someone actually needs. Often the best interface is the one you find a way not to build — a step removed, a decision made for the person, a default that quietly does the right thing. Design begins as subtraction.',
    evidence: { label: 'How I build', to: '/about' },
    pull: 'The problem is slippery and a blank screen is intimidating, so it is far easier to start drawing boxes and feel productive than to sit with what is actually being solved.',
    hold: 'I let myself sketch early, but I do not let the sketch decide the brief. The problem statement has to survive contact with the prototype, not the other way round.',
  },
  {
    n: '02',
    id: 'prototype',
    title: 'Prototype in the real thing.',
    lede: 'Motion and feel cannot be judged on paper.',
    body: 'I sketch fast, and in code. A transition, the weight of a spring, the way a card leans toward the cursor — none of it reads on a still frame. So I get a rough version moving early and let it tell me what is wrong, rather than defending a mockup that never had to survive contact with a pointer.',
    evidence: { label: 'See the Playground', to: '/playground' },
    pull: 'A throwaway built in real code is slower than a mockup, and you grow attached to the thing that already moves — the sunk cost of a working prototype is its own kind of bias.',
    hold: 'I keep the first version cheap and deletable, and I judge the feel, not the code. The prototype is a question I am asking the interface, never a commitment I am defending.',
  },
  {
    n: '03',
    id: 'whole-stack',
    title: 'Own the whole stack.',
    lede: 'Frontend, backend, native, and the data underneath.',
    body: 'Holding every layer is how the seams stay invisible. When the same hands shape the web, the iOS app, and the backend they share, the product stays coherent — nothing drifts, no boundary becomes an excuse. Breadth here is not a résumé line; it is what keeps the whole thing honest with itself.',
    evidence: { label: 'The range', to: '/range' },
    pull: 'Breadth is the natural enemy of depth. The specialist will always know their one layer better than I know all of them, and there are only so many hours to go deep in.',
    hold: 'I go deep where the product actually lives and stay fluent everywhere else — enough to keep the seams invisible and to know exactly whom to learn from when a layer needs more than I have.',
  },
  {
    n: '04',
    id: 'motion-earns',
    title: 'Motion must earn its place.',
    lede: 'Animation is a tool for meaning, never decoration.',
    body: 'Every movement on this site is there to guide attention, explain a change, or make a surface feel touchable — and if it cannot say why, it comes out. It is also always reduced-motion aware: the moment someone signals they want the room to hold still, it does, without losing the meaning underneath.',
    evidence: { label: 'On motion', to: '/craft' },
    pull: 'Motion is the most satisfying part to build, which is exactly why it is the easiest to over-use — a transition can be defended with "it feels nice" long after it has stopped meaning anything.',
    hold: 'Every animation has to answer one question: what does this explain? If the honest answer is "it looks cool", it comes out — and all of it folds flat the moment someone asks the room to hold still.',
  },
  {
    n: '05',
    id: 'small-moments',
    title: 'Sweat the small moments.',
    lede: 'The craft lives in the details no one is meant to notice.',
    body: 'The timing of a transition, the optical weight of a heading, the spacing between two things, the empty and the just-tapped states nobody documents. This is the slow part, and it is where good software starts to feel like someone cared. People rarely see it; they always feel it.',
    evidence: { label: 'The design language', to: '/design' },
    pull: 'The details nobody is meant to notice are, by definition, the first things cut when time runs short — no one files a bug for an empty state that is merely plain rather than cared for.',
    hold: 'I treat the empty and the just-tapped states as part of the feature, not polish to bolt on later, because later almost never comes and the feeling of care is built in those exact moments or not at all.',
  },
  {
    n: '06',
    id: 'made-not-assembled',
    title: 'Make it, do not assemble it.',
    lede: 'No template underneath, nothing pulled from a shelf.',
    body: 'This whole site is hand-built — every animation component written here, not installed. Not out of stubbornness, but because a portfolio about craft should be made with craft, and because knowing a thing well enough to build it from scratch is the only way I trust that I actually understand it.',
    evidence: { label: 'By the numbers', to: '/numbers' },
    pull: 'Hand-building is slower, and most of the time the library is genuinely good enough — choosing the harder path can be stubbornness dressed up as principle.',
    hold: 'On a portfolio about craft the making is the point, so here I choose the slow path on purpose. But when the goal is the product and not the practice, I still reach for the right tool — this is the one belief I apply deliberately, not everywhere.',
  },
  {
    n: '07',
    id: 'ship-refine',
    title: 'Ship, then refine in the open.',
    lede: 'Real products beat perfect plans.',
    body: 'I would rather get something in front of people and watch how it is really used than polish it in private until the moment has passed. This site grows the same way it argues you should work — a little most days, one coherent improvement at a time, with the whole history public.',
    evidence: { label: 'The build log', to: '/changelog' },
    pull: 'Shipping early means shipping rough, and rough in public is uncomfortable — it is tempting to keep polishing in private until the work can only be judged finished.',
    hold: 'I would rather be corrected by reality than by my own imagination. The whole history stays public precisely because the rough edges are the honest part, not the thing to hide.',
  },
  {
    n: '08',
    id: 'stay-honest',
    title: 'Stay honest.',
    lede: 'No invented metrics, no borrowed credit, no fake polish.',
    body: 'Everything stated here is true or clearly marked as a placeholder to fill in. No fabricated clients, no vanity numbers, no testimonials I never received. A placeholder said out loud is worth more than a claim that cannot be backed — the trust is the point, and it is the one thing you cannot animate your way into.',
    evidence: { label: 'The questions people ask', to: '/answers' },
    pull: 'A confident invented number reads better than an honest placeholder, and in the moment almost nobody checks — the lie is cheap exactly when it is most tempting.',
    hold: 'Someone always checks eventually, and the one time a claim does not hold up costs more than every polished metric ever earned. A placeholder said out loud is the flex, not the weakness.',
  },
]

export const PRINCIPLE_COUNT = PRINCIPLES.length
