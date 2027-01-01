// Writing — an honest, in-the-open notes section.
//
// This is a real, intentional part of the site. Most pieces are still being
// written: every such entry is a genuine topic Arseniy plans to write about,
// marked `status: 'planned'` so it reads as an honest promise, not a fabricated
// post. When a piece is actually written it flips to `status: 'published'`, gets
// a real `date`, and carries a `body` — the finished prose, rendered on its
// detail page. NOTHING here pretends to be finished, and no note invents a
// claim, a client, or a result.
//
// Keep it honest: only topics he actually means to write, in his own voice,
// and a `body` only once the piece is genuinely written. The one published
// piece so far — "Building this site in the open" — is deliberately about a
// subject every reader can verify against the repo itself, so none of it rests
// on a claim you have to take on faith.

import { COMPONENT_COUNT } from './stats'

export type NoteStatus = 'planned' | 'published'

/**
 * One block of a published note's body. Kept deliberately small: a paragraph,
 * a sub-heading, or a pulled-out line. No raw HTML, no fabricated structure —
 * just the shapes real prose actually needs, so the detail page can render a
 * finished piece with proper rhythm instead of one undifferentiated wall.
 */
export type NoteBlock =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'quote'; text: string }

export interface Note {
  slug: string
  title: string
  /** One honest line on what the piece will be about. */
  summary: string
  /** A single grouping tag, used by the on-page filter. */
  tag: NoteTag
  status: NoteStatus
  /** ISO date, only once genuinely published. */
  date?: string
  /**
   * The threads Arseniy actually means to pull in the finished piece. These
   * are honest planning notes — an outline of intent, NOT fabricated
   * conclusions or claims. Shown on the note's detail page while it is still
   * in draft, so a reader can see where it is headed.
   */
  plan?: string[]
  /**
   * The finished prose, present ONLY on a published piece. An ordered list of
   * blocks the detail page renders in sequence. Honest by construction: write
   * it only when the piece is actually written.
   */
  body?: NoteBlock[]
}

export type NoteTag = 'Craft' | 'Building in the open' | 'AI' | 'iOS'

// The filter tabs, in display order. "All" is prepended by the page.
export const NOTE_TAGS: NoteTag[] = ['Craft', 'Building in the open', 'AI', 'iOS']

export const NOTES: Note[] = [
  {
    slug: 'the-motion-you-can-turn-off',
    title: 'The motion you can turn off',
    summary:
      'Somewhere in their settings, a lot of people have quietly asked every interface to hold still. Most never hear the answer. On this site the answer is a real design, not a switch that guts the page — and building the stillness first turned out to be the best test of whether the motion was ever saying anything.',
    tag: 'Craft',
    status: 'published',
    date: '2027-01-01',
    plan: [
      'The OS asked a real question — "reduce motion" — and most interfaces never answer it honestly',
      'Designing the still frame, not just disabling the animation',
      'If the meaning lived only in the movement, the movement was lying',
    ],
    body: [
      {
        type: 'p',
        text: 'There is a setting on every phone and most computers called, roughly, "reduce motion." People turn it on for reasons that have nothing to do with taste: inner-ear conditions that make a sliding screen genuinely nauseating, migraines that a parallax background can trigger, a kind of attention that a restless interface quietly shreds. It is not a niche. And for the person who has it switched on, it is a standing request made once and meant for every screen they will ever open: please, hold still. The web gave us a way to hear that request years ago. Most sites still act as if it was never asked.',
      },
      {
        type: 'p',
        text: 'This one is dense with motion — aurora that keeps Berlin time behind the hero, a few hundred things in the playground that spin, settle, flock, and tick. So the request matters here more than most places, not less. Every animated piece on this site checks whether the person asked for stillness before it moves a single pixel. That was not a late pass for compliance. It is built into the components from the first line, the same way a button is built to be focusable from the first line, because retrofitting calm onto something designed to thrash is a worse job than just designing the calm in.',
      },
      {
        type: 'quote',
        text: 'Reduce motion is not a request to break the page. It is a request to show the same thing without making the person seasick to see it.',
      },
      { type: 'h', text: 'The lazy answer, and why I will not ship it' },
      {
        type: 'p',
        text: 'The easy way to honour the setting is to treat it as an off switch: detect it, kill every animation, and leave whatever is underneath. Sometimes what is underneath is fine. Often it is a ruin — a carousel frozen on slide one with no way to see the rest, a counter stuck at zero because the count only ever happened during the count-up, a chart that was drawn by a stroke animation and therefore simply is not drawn. The person who asked for less motion did not ask for less content. They asked for the same thing, standing still. Handing them a broken stub is a different, ruder answer to a reasonable question, and it is the answer most "we support reduced motion" badges are quietly hiding.',
      },
      {
        type: 'p',
        text: 'So the rule I hold myself to is that the reduced-motion state has to be a real state — something I actually designed, not the wreckage left when the motion is subtracted. The carousel shows its slides as a plain, scrollable row. The counter renders its final number immediately, because the number was the point and the climbing was decoration. The chart paints its final shape in one go instead of drawing itself. Nothing that carried meaning disappears; only the travel does. It is more work, because it is two designs instead of one. It is the work the setting is asking for.',
      },
      { type: 'h', text: 'Designing the still frame' },
      {
        type: 'p',
        text: 'The useful discipline, once I stopped treating it as a chore, was to design the still frame as if it were the only one. If this piece never moved, would a person understand what it is and what it is saying? For a lot of components the honest answer forced a better composition: a layout that reads at rest, a label that does not depend on a thing sweeping past to make sense, a state that is legible the instant it lands instead of only after it performs. The motion then gets layered on top of something that already works, rather than being the thing that makes it work. That ordering is quietly the whole trick. A piece that is incoherent until it animates is a piece that has outsourced its meaning to the animation, and animation is the one part of it some of your audience has explicitly switched off.',
      },
      {
        type: 'p',
        text: 'It also kept the behaviour honest in a way I did not expect. Building the stationary version first is a cheap, brutal test of whether a given motion is earning its place or just covering for a weak idea. If the still frame is dull and the moving one is exciting, the exciting part was doing work the design should have been doing on its own. More than once that test sent me back to fix the thing itself instead of dressing it in movement. The reduced-motion state stopped being the degraded version and became the proof: if it holds up at rest, the motion is a gift on top; if it falls apart, the motion was a crutch.',
      },
      { type: 'h', text: 'One place it lives, so it cannot drift' },
      {
        type: 'p',
        text: 'None of this survives if each component decides on its own whether the person wants stillness, because then one of a few hundred pieces will forget, and the one that forgets is the one that makes someone feel ill. So the preference is read in one place and handed down, the same way the single accent colour and the type scale are — a component asks a shared source whether to move, it does not go sniffing the media query itself. That is partly tidiness and mostly safety: a rule enforced in one spot is a rule you can actually keep, and "every animated piece respects this" is only true if there is a single thing they all have to pass through to animate at all.',
      },
      {
        type: 'p',
        text: 'The whole stance comes down to a small idea I believe about interfaces in general: the person using the thing gets to set the terms, and a setting they took the trouble to turn on is not a suggestion I get to override because my version looks better in a demo. Motion is something I love building and it is most of what this site is for. But the motion you can turn off, and that leaves something whole behind when you do, is the only kind I think is honest to ship.',
      },
    ],
  },
  {
    slug: 'why-i-build-toys',
    title: 'Why I build toys',
    summary:
      'Most of the things in the playground have no reason to exist. A kalimba, a pinball table, a labyrinth you tip to play. They are not products and they were never going to be. Building them anyway is the most deliberate thing I do.',
    tag: 'Craft',
    status: 'published',
    date: '2026-12-09',
    plan: [
      'The toy as the honest unit of practice — no brief, no stakeholder, nowhere to hide',
      'Why a thing with no reason to exist teaches more than a thing that has to ship',
      'How the toys feed the real work without ever becoming it',
    ],
    body: [
      {
        type: 'p',
        text: 'There is a thumb piano in the playground. Eleven tuned steel tongues drawn in SVG, the lowest one clamped in the middle the way a real kalimba tunes itself, the scale zig-zagging outward from there. You can press a tongue, drag across them to strum, or play the whole thing from the keyboard. Nobody asked for it. It is not a feature of anything, it will never be sold, and if it vanished tomorrow no plan anywhere would change. I built it over an evening because I wanted to find out whether I could make a plucked string sound honest out of nothing but an oscillator and a drawing. That is a toy, and building toys is the most deliberate thing I do.',
      },
      {
        type: 'p',
        text: 'It is easy to mistake a playground like this for a showcase — a wall of effects put up to prove I can make effects. It is the other way around. The point was never to have them; the point was to build them. Each one started as a question I could not yet answer by sitting still: how does a chaotic pendulum actually move, what makes a gear train mesh without slipping, why does one easing curve feel expensive and another feel cheap. The toy is just the shape the question takes once I decide to answer it with my hands instead of my memory.',
      },
      {
        type: 'quote',
        text: 'A toy has no brief, no stakeholder, and nowhere to hide. If it is boring, that is on me. If it feels wrong, there is no one else to blame.',
      },
      { type: 'h', text: 'The honest unit of practice' },
      {
        type: 'p',
        text: 'Real work is full of places to hide. A feature can be dull and still ship because it was on the roadmap; a screen can feel slightly wrong and survive because fixing it was not worth the argument; a rough edge can hang around for months because the thing around it is valuable enough to carry it. None of that is dishonesty, it is just how shipping works — you are always trading the perfect version against the one that is due. But it means the work is never only a test of craft. It is a test of craft tangled up with deadlines, other people, and what the product can afford.',
      },
      {
        type: 'p',
        text: 'A toy strips all of that away. There is no brief, so the idea has to be its own justification. There is no stakeholder, so if it is boring the only person who signed off on boring is me. There is nowhere to hide a weak moment behind a strong quarter, because there is no quarter — there is just the thing, finished or not, feeling right or not. That is uncomfortable in exactly the way practice is supposed to be. It is the difference between playing a piece with the sheet music open and playing it from memory with the room listening. The toy is the room.',
      },
      { type: 'h', text: 'A thing with no reason to exist' },
      {
        type: 'p',
        text: 'The counter-intuitive part is that the pointlessness is the whole mechanism. When a thing has to ship, you learn exactly as much as shipping requires and then you stop, because stopping is responsible — more learning on the clock is more cost. When a thing has no reason to exist, there is no natural place to stop except the place where it is actually good. So I keep going past the point where a product would have cut me off: past the version that works, into the version that feels like the real object. The labyrinth did not need honest rolling physics to be a maze; I gave it honest physics because a maze that tips wrong is not worth having. The pinball flippers did not need to hand the ball their own swing so a late flick fires it harder; they got it because that is the detail that separates a pinball table from a toy that looks like one.',
      },
      {
        type: 'p',
        text: 'None of that extra care is visible on a résumé. You cannot put "spent a weekend getting the weight of a steel ball right" on a list of skills. But it is the only way I know to actually acquire the weight of a steel ball as a thing my hands understand, and once they understand it, they keep it. The toy is where I pay the cost of learning something properly, in a place where paying too much is allowed.',
      },
      { type: 'h', text: 'How the toys feed the work' },
      {
        type: 'p',
        text: 'The techniques do not stay in the playground. The single-canvas, one-animation-frame discipline that keeps a few hundred heavy pieces from melting a laptop is the same discipline that keeps the real work smooth. The habit of giving every moving thing a calm reduced-motion fallback was learned here first, one toy at a time, until it stopped being a step and became the way I build. The instinct for how long a transition should last before it starts to feel slow — that came from tuning a hundred of them with no one waiting on the result, which is the only condition under which you can afford to tune a hundred of them.',
      },
      {
        type: 'p',
        text: 'So the toys are not a detour from the work; they are where the work gets its hands trained before it matters. When a real interface needs a moment of motion, I am not reaching for a library and hoping. I am reaching for something I already built from scratch in an evening when the only stakes were my own standards. That is the whole return on building things that have no reason to exist: by the time the thing with a reason to exist arrives, I have already met its hard parts, alone, in a toy, where getting them wrong cost nothing and getting them right cost exactly as much as it needed to.',
      },
      {
        type: 'p',
        text: 'That is why the playground is not the lightweight corner of this site. It is the workshop. The products are what I ship; the toys are how I stay worth shipping them.',
      },
    ],
  },
  {
    slug: 'the-dice-are-loaded-on-purpose',
    title: 'The dice are loaded on purpose',
    summary:
      'Almost every generative piece here is random, and almost none of it is. The art is drawn from a seed, so the same cast comes up every time; the one place real chance lives is a game, where not knowing is the point. Why the dice are loaded, and where they must not be.',
    tag: 'Craft',
    status: 'published',
    date: '2026-12-24',
    plan: [
      'Why a seed, not real randomness, draws every generative picture here',
      'What reproducibility buys: a still frame you chose, a bug you can summon back',
      'The one place I want chance to be genuinely unknowable — and why',
    ],
    body: [
      {
        type: 'p',
        text: 'The generative poster on this site looks like it was dealt from a shuffled deck. A head of florets, or a field of drifting streamlines, or a scatter of beaded rings — each one feels like a one-off, a thing chance happened to arrange this particular way. It is not. The whole picture is a pure function of four values: a motif, a palette, a density, and a single integer seed. Hand it the same four numbers and it draws, pixel for pixel, the exact same poster it drew last time. The renderer never once calls on real randomness. Every scattered petal, every wandering line, comes out of a seeded generator that produces the same stream of "random" numbers every run. The dice are loaded, and they are loaded on purpose.',
      },
      {
        type: 'p',
        text: `That is not one tool's quirk; it is how the playground is built. More than fifty of the generative pieces in here run on the same small seeded function and never touch the language's own random at all. The slime mould grows the same branching mesh every load. The frost grows the same crystals. A field of meteors streaks the same way each time you arrive. There are over ${COMPONENT_COUNT} hand-built pieces on this site, and the ones that look most like pure chance are the ones holding chance on the tightest leash.`,
      },
      {
        type: 'quote',
        text: 'A seeded picture is not less random to look at. It is just random the same way twice — which turns out to be the difference between a toy and a thing you can trust.',
      },
      { type: 'h', text: 'Why a seed instead of the real thing' },
      {
        type: 'p',
        text: 'The lazy version of generative art reaches for the language\'s built-in random and lets the picture fall out however it falls. It is one line shorter and it costs you three things you do not notice you have lost until you need them. The first is that you can never show anyone the piece you are looking at right now, because the next render is a stranger. The second is that you can never return to it yourself — the composition you spent ten minutes nudging toward "good" is gone the instant the component remounts. The third, and the one that bit me often enough to end the argument, is that you can never reproduce a bug: a glitch that only appears in one arrangement out of a thousand is unfixable if you cannot summon that arrangement back on command.',
      },
      {
        type: 'p',
        text: 'A seed fixes all three at once. Because the picture is a pure function of its seed, the seed is a complete, portable description of it — a number you can write down, put in a URL, hand to someone else. The workshop page where you tune the poster does exactly that: it shows you the seed, and every curated starting point on it is just a remembered seed that produced a composition worth keeping. "Randomize" is the one deliberate place chance is allowed to enter — and all it does is draw a fresh seed, which is to say it picks which fixed picture you will see, not what the picture is made of. Nothing downstream of that number is left to luck.',
      },
      {
        type: 'quote',
        text: 'Real randomness gives you a different picture every time. A seed gives you every picture, and lets you go back to the one that was right.',
      },
      { type: 'h', text: 'The still frame is a choice, not a freeze' },
      {
        type: 'p',
        text: 'This is also quietly why the reduced-motion versions of these pieces hold up. When someone has asked their system to stop animation, a generative toy should not simply pause mid-tumble on whatever frame it happened to be on — that is a freeze, and it looks like one. Because the whole arrangement is determined by its seed, the still state can be a composition I actually chose: the generator is run forward to a settled, considered moment and drawn once, calm and complete, the same every visit. The reader who turned motion off does not get a broken snapshot of the animated version. They get a finished picture that was always going to be waiting for them there.',
      },
      {
        type: 'p',
        text: 'None of that is possible if the art is drawn from genuine chance. You cannot hand someone a considered still frame of a thing whose every frame is a coin-flip. Determinism is what lets the moving version and the motionless version be two honest renderings of the same decided object, rather than one real piece and one apology.',
      },
      { type: 'h', text: 'Where I want the dice honest' },
      {
        type: 'p',
        text: 'And then there is exactly one place on this site where I throw all of that away, and reach for real, unseeded randomness on purpose. The games. When the code-breaking board deals its secret combination at the start of a round, that draw is a genuine random one — not a seed, not a reproducible stream, nothing I or anyone else could predict. It would be trivial to seed it and make the game deterministic too. It would also ruin it. The entire experience of that game is not knowing, and a secret that could be reconstructed from a number on the page is not a secret. So the code is a fair, real draw, made once, and never nudged afterward to keep you guessing — the board you are reading is the honest one from the first move.',
      },
      {
        type: 'p',
        text: 'That is the actual craft, and it is not "use a seed." It is knowing which kind of chance each thing wants. A picture wants chance you can return to, because the value is in the arrangement and you want to keep the good ones. A game wants chance you cannot return to, because the value is in the surprise and reproducibility would destroy it. Pick the wrong one and you get a gallery you can never curate, or a puzzle with the answer printed in the margin. The dice are loaded everywhere it helps, and left honest in the one place loading them would cheat.',
      },
      {
        type: 'p',
        text: 'You can check all of this, the way you can check everything here. Open the workshop, read off a seed, and reload — the same poster comes back. Open the game and start a round twice — the code is different both times. Same site, two opposite decisions about randomness, each made because it was the true one for the thing in front of me.',
      },
    ],
  },
  {
    slug: 'the-names-are-half-the-work',
    title: 'The names are half the work',
    summary:
      'Every component here is named for the real thing it is — a linkage after the engineer who drew it, a curve after the problem it solves. Naming is not labelling after the fact. It is where the thinking is forced to be honest.',
    tag: 'Craft',
    status: 'published',
    date: '2026-12-08',
    plan: [
      'Why a vague name is usually a bug you have not found yet',
      'Naming the thing for what it is, not the role it plays today',
      'The name as the smallest unit of taste in a whole system',
    ],
    body: [
      {
        type: 'p',
        text: 'There is a component in here called Peaucellier. It draws a dead-straight line out of nothing but rotating arms — a linkage a Victorian engineer worked out when the open question of his day was how to turn circular motion into exactly straight motion with no ruler to trace against. I did not call it StraightLineThing, or LinkageDemo, or Mechanism4. I called it what it actually is. That choice — what to call the thing — is one I make hundreds of times building a site like this, and I have come to think it is not the clerical step you do after the thinking is finished. A good part of the time, it is the thinking.',
      },
      {
        type: 'p',
        text: 'A name is the first honest test of whether you understand what you have built. When the right name arrives easily, it is usually because the thing does one clear job and you know what that job is. When you catch yourself reaching for something mushy — Helper, Manager, Wrapper, Utils, a plain noun with Data stapled on the end — that vagueness is almost never a naming problem. It is the thing quietly telling you it does two jobs, or none in particular, or a job you have not yet named even to yourself. The bad name is a symptom. The fix is upstream, in the thing, not in the label you were about to paint over it.',
      },
      {
        type: 'quote',
        text: 'You rarely have a naming problem. You have an understanding problem polite enough to show up first as a naming problem.',
      },
      { type: 'h', text: 'Name the thing, not the role it plays today' },
      {
        type: 'p',
        text: 'The second rule I hold to is to name a thing for what it is, not for where it happens to sit right now or what it happens to do for me today. A card that shows a project this week should not be called ProjectCard if what it really is is a spotlight-following surface that could hold anything — because the day I reach for it to hold something that is not a project, the name becomes a small lie I either have to honour or rename my way around. Names drift out of truth faster than almost anything else in a codebase, and every one that has drifted is a quiet tax on the next person to read it. That person is usually me, months later, trusting a label that stopped being accurate and not knowing it.',
      },
      {
        type: 'p',
        text: 'So the pieces here are named for their own nature, not their current errand. The thing that simulates a walking linkage is Strandbeest, after the kinetic sculptures it moves like. The control that traces the fastest path a bead can fall is Brachistochrone — the real, three-hundred-year-old name of that exact problem. The field that draws the patterns sand settles into on a vibrating plate is Chladni, after the physicist who first catalogued them. The name points straight at the real subject, so anyone who knows the subject knows the file before they open it, and anyone who does not has a true word to go and look up. A name can teach you something. A label can only tell you which box you are looking at.',
      },
      { type: 'h', text: 'The smallest unit of taste' },
      {
        type: 'p',
        text: 'Naming is also, quietly, a design decision — the smallest one there is. The words you pick set the voice of a whole system before a single pixel is drawn. When the names are plain, specific and unembarrassed, the code reads like prose and the thing feels considered, like someone was home when it was made. When they are jargon, or cute, or hedged about with abbreviations nobody expands, the whole system feels either anxious or a little pleased with itself, and a reader picks that up without being able to say quite why. The voice of a thing is set in its smallest parts, and its names are the smallest parts that still carry meaning.',
      },
      {
        type: 'p',
        text: 'I spend real time on this — more than is strictly efficient, by the standards of anyone counting the minutes. I will sit with a thing a beat longer than I need to, trying names until one fits like it was always the word for it. It is the same instinct as the single accent colour used sparingly, or every component built by hand: a belief that the small invisible decisions are exactly the ones that add up to whether something feels made or merely assembled. A name is cheap to leave bad and cheap to the writer who does. It is the reader who pays, every time.',
      },
      {
        type: 'quote',
        text: 'A good name is free to the reader and expensive to the writer. That trade, made over and over, is a large part of what craft even is.',
      },
      {
        type: 'p',
        text: 'You can check this the way you can check everything else here. The components are listed by name across the playground and the library; open any one and the file behind it carries that same name, and the name is almost always the real thing it is — the mechanism, the curve, the person who first drew it — rather than a role it was pressed into for the afternoon. I did not name them this way to look clever; half of these names send you to a dictionary, which is the opposite of clever. I named them to stay honest. A name is a promise about what is inside, and I would far rather keep that promise now than quietly clean up after a broken one later.',
      },
    ],
  },
  {
    slug: 'the-discipline-of-one-accent',
    title: 'The discipline of one accent',
    summary:
      'This whole site is near-black, off-white, and exactly one other colour — a single lime green. Spending it everywhere would make it worthless. Why one accent, used sparingly, is the rule that keeps the whole thing calm.',
    tag: 'Craft',
    status: 'published',
    date: '2026-12-07',
    plan: [
      'Why a palette you spend everywhere stops meaning anything',
      'Scarcity as the thing that lets one colour point at what matters',
      'What a single accent costs, and why the constraint does the designing',
    ],
    body: [
      {
        type: 'p',
        text: 'This site is built from almost nothing. A near-black background, an off-white for the words, and exactly one other colour — a single lime green — that carries everything meant to catch your eye. The primary action on a screen is that green. The live status dot is that green. The one thing you are supposed to look at first is that green, and nothing else is allowed to be. That was a decision made on purpose, not a palette I ran short of.',
      },
      {
        type: 'p',
        text: 'The easy mistake is the opposite one, and it is easy because every step of it is reasonable. You give errors a red. You give links a blue. You add a warm tone for warnings, a cool one for information, a soft gradient behind the hero because it looked a little bare. Each choice is defensible on its own. Put them all on one page and you get a surface where five things are competing for the eye and none of them wins — a layout that is loud everywhere, which is the same as being emphatic nowhere.',
      },
      {
        type: 'quote',
        text: 'An accent you spend everywhere is not an accent. It is just another colour, and the eye quickly learns to ignore all of them equally.',
      },
      { type: 'h', text: 'Scarcity is what makes it mean something' },
      {
        type: 'p',
        text: 'The lime works precisely because it is rare. When almost nothing on the screen is coloured, the one thing that is reads instantly — this matters, go here, this is live — before you have consciously parsed anything. That signal is carried entirely by the contrast with everything around it, not by the hue itself. Use the colour twice as often and each use is worth half as much; the eye no longer has a single bright thing to land on, only a scatter of them to sort through. Restraint here is not a style sitting on top of the system. It is the thing that lets the system point at anything at all.',
      },
      {
        type: 'p',
        text: 'So I ration it, deliberately and the whole way down. The accent marks the single most important action on a view, the live state, the place the eye should go first — and then it stops. A secondary action gets a quiet white label and a thin border. A tertiary one gets less than that. The hierarchy on every page is built by withholding colour far more than by adding it: the most important thing is green, and everything else earns its place by being calm enough to let the green be seen.',
      },
      { type: 'h', text: 'Dark is a decision too' },
      {
        type: 'p',
        text: 'The near-black is not only a mood; it is a stage. On a dark field a single bright accent and clean type have somewhere to glow, and the composition is carried by space, weight, and type while the one colour does the pointing. The background also keeps me honest, because dark is unforgiving. There is nowhere for a busy, over-decorated layout to hide on it — clutter shows up immediately, the way a smudge shows on glass. The restraint the single accent asks for, the background quietly enforces.',
      },
      {
        type: 'quote',
        text: 'Restraint reads as confidence. A page that is sure of what matters does not need to say so in five colours.',
      },
      { type: 'h', text: 'The constraint does the designing' },
      {
        type: 'p',
        text: 'The cost is real, and it is the entire point. With one accent you cannot solve a hierarchy problem by reaching for another colour. If two things on a screen both feel important, you are forced to actually decide which one wins — because you have exactly one way to say "look here," and you can only honestly say it once per view. That is harder than it sounds. Nearly every time I have wanted a second accent, the real problem was not a missing colour; it was a screen trying to do too much at once, and the right fix was to cut, not to paint.',
      },
      {
        type: 'p',
        text: 'You can check this the way you can check everything else here. Scroll any page and watch where the green actually lands. It is never crowded, and it is almost always sitting on the one thing that matters most right then — the action to take, the state that is live, the way forward. One colour, used sparingly, was never a limitation I worked around. It is the rule that let the whole site stay quiet enough to be read.',
      },
    ],
  },
  {
    slug: 'no-kit-every-piece-by-hand',
    title: 'No kit: every piece by hand',
    summary:
      'There is a faster way to build an interface than the one I use: install a component kit and assemble. I build every piece from scratch instead. What that costs, and the two things it buys that nothing else does.',
    tag: 'Craft',
    status: 'published',
    date: '2026-12-07',
    plan: [
      'The honest case for a component kit, and why I still pass on it',
      'What you actually learn when there is no component to reach for',
      'Taste as the thing a kit quietly makes for you',
    ],
    body: [
      {
        type: 'p',
        text: 'There is a faster way to build this site than the one I chose. I could have installed a component kit — one of the good, well-made ones — and had a button, a dialog, a dropdown, a tooltip and a tab bar on the screen in an afternoon, each one accessible, each one tested, each one better in isolation than the first version I would write by hand. That is not a straw man. It is the sensible default, and for most work it is the right call. I want to be honest about that before I explain why I did the opposite.',
      },
      {
        type: 'p',
        text: 'Because I did do the opposite, all the way down. Every component on this site is written from scratch — no UI kit, no headless library, no copied snippet quietly doing the hard part. That is a real cost, paid in hours, and it would be a silly thing to boast about if the point were speed. The point was never speed. It was the two things building by hand gives you that a kit, by its nature, takes away.',
      },
      {
        type: 'quote',
        text: 'A kit hands you the component and keeps the understanding. Building it yourself is how you buy the understanding back.',
      },
      { type: 'h', text: 'You learn the thing you were about to skip' },
      {
        type: 'p',
        text: 'The first time you build a dropdown that actually works, you discover how much of a dropdown is not the dropdown. It is the focus that has to move into the menu and come back to the trigger when it closes. It is the arrow keys that walk the options and the typeahead that jumps to the one starting with the letter you pressed. It is the click outside that dismisses it, the Escape that does the same, the way it has to decide whether to open upward because it is near the bottom of the screen. The visible part — the little panel that appears — is maybe a tenth of the work. The other nine tenths is the behaviour nobody photographs, and it is exactly the part a kit does for you so well that you never find out it was there.',
      },
      {
        type: 'p',
        text: 'That is the trade I was not willing to make. When you install the component, you get the behaviour and you skip the lesson. The next time you need something the kit does not ship, you are back at zero, because you learned how to configure a dropdown, not how one works. Building it by hand is slower exactly once. After that, the knowledge is yours, and the second dropdown — or the thing that is almost a dropdown but not quite, which is where real products actually live — is something you can reason about instead of search for.',
      },
      {
        type: 'p',
        text: `There are over ${COMPONENT_COUNT} hand-built pieces in here now, and the number matters less than what it did to me to build them. Somewhere in the middle of that pile, the categories stopped being black boxes. A disclosure, a date picker, a command palette, a slider, a tab list — these stopped being things I would reach for and became things I understand from the inside, keyboard model and all. You cannot buy that understanding. You can only build your way into it.`,
      },
      { type: 'h', text: 'A kit also makes your taste for you' },
      {
        type: 'p',
        text: 'The second cost is quieter and, I think, the more important one. A component kit does not just ship behaviour; it ships a set of decisions. How fast a thing animates in. How round the corners are. How a focus ring looks, how far a press depresses, how loud an error is allowed to be. Those are taste decisions, and when you install the kit you adopt them wholesale, usually without noticing, because they arrive pre-made and reasonable and there is no moment that forces you to choose.',
      },
      {
        type: 'p',
        text: 'The trouble is that taste is the thing a portfolio is supposed to be about. If every surface here were assembled from the same kit a thousand other sites use, I could tell you I have taste, but I would have no way to show it — the decisions a visitor would be reacting to would be someone else’s. Building each piece by hand means every one of those small choices was actually made, on purpose, by me, and they were made to agree with each other. The timing curve on a reveal is the same family as the spring on a button is the same restraint as the single lime accent used sparingly across the whole thing. That coherence is not a feature you can install. It is what is left when one person makes every decision and makes them to match.',
      },
      {
        type: 'quote',
        text: 'Coherence is what is left when one person makes every small decision and makes them agree. No kit can hand you that, because a kit is the decisions of someone who never saw your site.',
      },
      { type: 'h', text: 'When I would reach for the kit anyway' },
      {
        type: 'p',
        text: 'I am not trying to turn a personal choice into a rule for everyone. On a team shipping a product to a deadline, a good component kit is often the professional, responsible answer: it is accessible out of the box, it is battle-tested, and it frees the team to spend its hours on the problem that is actually theirs rather than rebuilding a dropdown the world already has. Reaching for it there is not laziness; it is knowing where the real work is. I have built on kits, and I will again.',
      },
      {
        type: 'p',
        text: 'But this site is not that. Its entire job is to be the thing itself — the evidence, not a description of it. A portfolio assembled from a kit would be a claim about craft wearing someone else’s craft. So here, where the making is the whole point, the slow way is the only honest one. The hours it cost are the hours the site is made of.',
      },
      {
        type: 'p',
        text: 'You can check this the way you can check everything else here. Open the library, open the playground, and poke at the pieces. None of them came out of a box. That is not a flex about effort — it is just where the understanding and the taste both actually came from, and I would rather you were able to see that than take my word for it.',
      },
    ],
  },
  {
    slug: 'the-states-nobody-screenshots',
    title: 'The states nobody screenshots',
    summary:
      'Every control is really a handful of states — hover, focus, pressed, loading, empty, error, done — and most designs draw only the first. Why the forgotten ones are where the craft actually lives.',
    tag: 'Craft',
    status: 'published',
    date: '2026-12-05',
    plan: [
      'Why the resting state is the easy ten percent, and a trap',
      'The seven states hiding inside one plain button',
      'Loading, empty, and error — the states a happy demo never reaches',
    ],
    body: [
      {
        type: 'p',
        text: 'A button in a design file is almost always drawn once: sitting there at rest, looking its best. That is the state that photographs well, the one that ends up in the portfolio shot. It is also the least interesting state there is, and the easiest to get right. The real work — the part most interfaces quietly skip — is everything that happens to that button the moment someone actually touches it.',
      },
      {
        type: 'p',
        text: 'Because a button is not one thing. It is a small machine with a handful of states, and each one is a promise to the person using it. It has to look reachable under a pointer, show a keyboard exactly where it is, give a little under a press, acknowledge a click before the work behind it has finished, confirm the result in place, and — when it cannot be used — say so honestly instead of sitting there looking live and doing nothing at all. Draw only the resting state and you have drawn a picture of a button, not a button.',
      },
      {
        type: 'quote',
        text: 'The resting state is the ten percent that photographs well. The other ninety percent is the part that decides whether the thing feels trustworthy or broken.',
      },
      { type: 'h', text: 'A button is seven buttons' },
      {
        type: 'p',
        text: 'There is a page on this site, at /states, where I pulled one plain button apart into every state it actually has and labelled each with the reason it matters. Rest is the calm default. Hover is a small brightening — a pointer-only promise, never the whole affordance, because plenty of people never hover at all. Focus is a real, visible ring, the one most sites delete the day they discover the outline property; it is how a keyboard sees where it is, and removing it breaks the control for anyone not holding a mouse. Pressed is a touch of scale on the way down, so the press feels landed rather than guessed at. Loading holds the label’s width so the layout never jumps, and reads as busy rather than gone. Done shows the result where the label was, so success is felt at the point of action instead of announced in a banner somewhere else. Disabled is dimmed and honest, not hidden — a control that is unavailable should look unavailable, never like a live button that silently ignores you.',
      },
      {
        type: 'p',
        text: 'That is seven states for one of the simplest controls there is. A text field carries its own set — rest, focus, a value mid-typing, and a value that is wrong with the calm message that explains why. A list has three the happy demo almost never shows you: the shimmer while it loads, the content once it arrives, and the empty state for when there is nothing there yet.',
      },
      { type: 'h', text: 'The empty state is where honesty lives' },
      {
        type: 'p',
        text: 'The states that get forgotten are always the unglamorous ones, and they are forgotten in a predictable order: loading, empty, error. They are the states you only reach when something is slow, missing, or broken — which is to say, exactly when the person using your interface most needs it to behave. A demo with hand-picked data never gets near them, so they never get designed, so the first time anyone sees them is in production, raw and unconsidered: a spinner that shoves the whole page sideways when it resolves, a blank panel that could be loading or could be broken and gives you no way to tell which, an error swallowed in silence.',
      },
      {
        type: 'p',
        text: 'I treat those three as part of the control, not as edge cases bolted on at the end. An empty list should say, plainly and without drama, that there is nothing here yet — and, where it can, what would put something there. A loading state should reserve the space its content will fill, so the arrival is a fill and not a jump. An error should be legible, specific, and sitting right next to the thing that caused it. None of this is hard. It is just work that does not show up in a screenshot, which is precisely why it gets skipped.',
      },
      {
        type: 'quote',
        text: 'You design the happy path for the demo. You design the empty, loading, and error states for the actual person who shows up on a bad day.',
      },
      { type: 'h', text: 'Why I built a page for it' },
      {
        type: 'p',
        text: `I made /states a real page here for the same reason I keep everything else in the open: it is a claim I would rather you were able to check than take on faith. Every state on it is a live specimen you can poke at, each with a line on why it earns its keep, and every one of them respects reduced motion the way the rest of the site does. There are ${COMPONENT_COUNT} hand-built components in here, and the discipline that kept them from feeling templated was never the resting state — it was sweating the six or seven states hiding behind each one.`,
      },
      {
        type: 'p',
        text: 'The resting state is the part you show people. The other states are the part they live in. Getting the first one right makes a nice image. Getting the rest right is the whole job.',
      },
    ],
  },
  {
    slug: 'designing-for-the-keyboard',
    title: 'Designing for the keyboard',
    summary:
      'The whole site works end to end without a mouse — go-chords, a command palette, a skip link, and focus states built to be seen. Why keyboard access is craft, not a compliance checkbox.',
    tag: 'Craft',
    status: 'published',
    date: '2026-12-03',
    plan: [
      'Why I build the keyboard path first, not bolt it on last',
      'The go-chords, the command palette, and making focus visible again',
      'Treating access as a finished path, the way reduced-motion is',
    ],
    body: [
      {
        type: 'p',
        text: 'Most of this site moves, and that is the part people notice. The part I am prouder of is the part that holds still long enough to be driven entirely from the keyboard. Unplug the mouse and nothing here falls apart: you can reach every page, open every panel, run every control, and always see where you are. That was not an afterthought bolted on at the end to pass a checklist. It was a constraint I built against from the first component, because an interface that only works with a pointer is only half-built, and the missing half tends to be invisible precisely to the person building it.',
      },
      {
        type: 'p',
        text: 'The trap is that the keyboard path is easy to forget and impossible to fake. You test with a mouse because that is how your hand is already resting, the happy path works, and you move on. The reader who tabs through the page — because they must, or because they simply prefer to — meets a different site: one where focus vanishes into nowhere, where a custom control swallows the arrow keys, where the only way into the content is to tab past the entire navigation on every single page. None of that shows up in a screenshot. All of it shows up the instant someone actually tries.',
      },
      {
        type: 'quote',
        text: 'A pointer is one way to use an interface. The keyboard is the test of whether you actually built an interface, or just a picture of one that happens to respond to clicks.',
      },
      { type: 'h', text: 'The first key saves you from the chrome' },
      {
        type: 'p',
        text: 'The first focusable thing on every page is a link you normally never see: a "Skip to content" pill that only appears when it is focused, and jumps straight past the navigation into the main region. It is a small thing and it is the difference between a keyboard reader starting each page at the first word and starting it twenty tab stops deep in a menu they have already read. The main region is a real landmark that takes focus when you land on it, so the jump moves the actual cursor, not just the scroll — the next Tab continues from the content, where you asked to be, instead of snapping back to the top of the chrome.',
      },
      { type: 'h', text: 'Chords, because a map should be fast' },
      {
        type: 'p',
        text: 'A site with this many pages needs a fast way between them that does not route through a mouse and a menu. So it borrows a convention from the editors and mail clients that keyboard users already live in: tap g to arm a "go to" chord, then a single destination key — h for home, w for work, p for the playground, and so on. The armed state is shown, not hidden, so you are never guessing whether the first key registered, and it disarms itself after a short window or any key it does not recognise, so a stray g never leaves you in a strange mode. Tap ? anywhere and a help dialog lays out the whole map, because a shortcut you cannot discover is a shortcut for no one.',
      },
      {
        type: 'p',
        text: 'Above the chords sits a command palette on the key every reader of a modern app already reaches for — Cmd or Ctrl and K. It fuzzy-searches every page by name, so you can travel the whole site by typing a few letters and pressing Enter, never once leaving the home row. These are not power-user garnishes layered on top of a pointer-first design. They are the design: the keyboard is a first-class way to move through the site, given the same care as the links you click.',
      },
      { type: 'h', text: 'Focus is information, so let it be seen' },
      {
        type: 'p',
        text: 'Somewhere along the way the web decided the focus ring was ugly and started hiding it, which is a little like deciding the cursor is ugly and hiding that. Focus is not decoration. It is the keyboard reader’s equivalent of where the pointer is pointing — the single piece of state that answers "what will happen if I press Enter right now." Take it away and you have not cleaned anything up; you have blindfolded a whole category of visitor and left them pressing keys into the dark.',
      },
      {
        type: 'p',
        text: 'So focus here is visible and deliberate everywhere, and there is a page that does nothing but hold the interface states most work forgets — hover, focus, press, loading, empty, error, done — up to the light as live specimens, each with a line on why it earns the attention. Custom controls are built on real semantics rather than divs wearing hats, so a segmented filter answers to arrow keys, a dialog traps focus while it is open and returns it to the button that summoned it when it closes, and a thing that calls itself a button is reachable and pressable like one. The rule is plain: if you can do it with a mouse, you can do it from the keyboard, and you can always see what you are about to do.',
      },
      { type: 'h', text: 'A finished path, not a fallback' },
      {
        type: 'p',
        text: 'I think about keyboard access the same way I think about reduced motion, and on this site they are the same kind of promise. Reduced motion is not a stripped-down apology for the people who turned animation off; it is a second, equally finished version of each component, designed on purpose. Keyboard access is the same bargain. It is not the degraded experience you tolerate when the mouse is unavailable. It is a complete way to use the site, and it was built as one — which is why the loudest proof of it is a page you can drive like a shell, moving through the entire thing by typing, with no pointer in the room at all.',
      },
      {
        type: 'p',
        text: 'The honest reason to do all this is not a score or a badge. It is that an interface is a set of promises about who it is for, and the quiet ones are the most telling. A site that animates beautifully and traps a keyboard reader on the first screen has said something about whose visit it actually imagined. I would rather the site imagine everyone — and, as with everything else here, I would rather you check it than take my word: unplug the mouse, tap g then a letter, press Cmd-K, Tab through a page, and see whether it holds. If it ever does not, that is a bug, and it is one I want to fix.',
      },
    ],
  },
  {
    slug: 'the-voice-is-in-the-type',
    title: 'The voice is in the type',
    summary:
      'A site’s typography is its accent, not its outfit. Two typefaces, held with restraint, carry more of the feeling than color or layout ever could — notes on the type behind this one.',
    tag: 'Craft',
    status: 'published',
    date: '2026-11-28',
    plan: [
      'Type as the voice of an interface, not a finishing coat',
      'Why two faces — a serif that announces, a sans that explains',
      'Restraint, self-hosting, and how to check it on this site',
    ],
    body: [
      {
        type: 'p',
        text: 'Type is usually the last thing anyone decides, and it is treated like a finishing coat — pick something clean, make the headings bigger, move on. I have come to think that is exactly backwards. Type is the first thing a reader actually hears. Before they have parsed a single word, the shapes of the letters have already set a tone: brisk or warm, serious or playful, considered or thrown together. Typography is not the outfit a site wears. It is the voice it speaks in.',
      },
      {
        type: 'p',
        text: 'This site speaks in two. Inter carries the body and the interface — the quiet, legible work of a sentence you are meant to read straight through without noticing the letters at all. Fraunces, a variable serif, carries the display type: the headlines, the big statements, the page and project titles. One face for talking, one for announcing. Almost everything the site feels like, it feels like because of the gap between those two.',
      },
      {
        type: 'quote',
        text: 'You notice a typeface the way you notice an accent, not the way you notice a logo — quietly, underneath the words, shaping how everything else is heard.',
      },
      { type: 'h', text: 'Why two, and not one' },
      {
        type: 'p',
        text: 'The easy path is one sans-serif everywhere. It is safe, and it is why so many sites sound identical: competent, neutral, and instantly forgettable, like a room furnished entirely from one catalogue. A single well-made sans can hold a whole product together, but it tends to speak in one register, and a site that is only ever one register reads as templated even when every pixel was placed by hand. The second face is where a voice actually comes from.',
      },
      {
        type: 'p',
        text: 'So the display face here is a serif, and deliberately a warm, slightly characterful one. A serif set large does something a sans rarely does — it reads as editorial, as written rather than generated, as though a person chose these words and meant them. Fraunces in particular carries an optical-size axis, meaning the letterforms are drawn differently for a headline than for a caption, and this site lets that axis track the rendered size, so a title is not just body text made big but a genuine display cut with the flourishes that only make sense large. The contrast is the whole point: the serif announces, the sans explains, and the distance between them is most of the editorial feeling the site has.',
      },
      { type: 'h', text: 'Restraint is the whole trick' },
      {
        type: 'p',
        text: 'Two faces is already a decision about restraint, and the restraint does not stop there. One display face, one text face, a small set of weights, and a single accent color used sparingly — that is the entire kit. The temptation is always more: another weight for this one heading, a condensed cut for that label, a second accent because the first felt lonely. Each addition feels like richness in the moment and reads as noise in aggregate. A type system earns its coherence by what it refuses, not by what it includes. Saying no to the fourth weight is the same craft as cutting the animation that could not say why it was there.',
      },
      { type: 'h', text: 'Self-hosted, on purpose' },
      {
        type: 'p',
        text: 'The display face is not pulled from a font service on every visit. It is subset down to the characters the site actually uses, served from the site itself, and preloaded so the headlines paint in the right face from the first frame instead of flashing a fallback and reflowing a beat later. That is more work than a single link tag, and it buys two things worth having. Control, because the type is part of the build rather than a remote dependency that can change or quietly disappear. And honesty, because there is no third party watching who reads which page. The font is a file in the repository, like everything else here.',
      },
      { type: 'h', text: 'You can check this one too' },
      {
        type: 'p',
        text: 'Like the rest of the site, none of this asks to be taken on faith. There is a type specimen page that lays both faces out — every size, set side by side — and names exactly what carries what. Put a headline next to a paragraph and you can see the division of labour for yourself: the serif doing the announcing, the sans doing the reading. I would rather you look than believe me.',
      },
      {
        type: 'p',
        text: 'Typography is quiet by design. Done well, nobody comes away saying the type was good; they come away feeling the thing was considered, and the type is a large, invisible part of why. The voice of an interface is not in its copy alone — it is in the shapes the copy is set in. Choose those shapes with care, hold them with restraint, and the whole thing starts to sound like someone, instead of like a template with the serial numbers filed off.',
      },
    ],
  },
  {
    slug: 'building-with-models-not-around-them',
    title: 'Building with models, not around them',
    summary:
      'Weaving AI into a real product so it feels like part of the thing, not a chatbot bolted on the side. Notes from actually doing it.',
    tag: 'AI',
    status: 'published',
    date: '2026-11-26',
    plan: [
      'Making AI feel like part of the product, not bolted on',
      'Designing for the moments when the model is wrong',
      'The seam between deterministic code and a model',
    ],
    body: [
      {
        type: 'p',
        text: 'The easy way to add AI to a product is to put a chatbot in the corner. A little bubble, a text box, a model behind it, and you can say the thing has AI now. I have built that version, and I have deleted it. It is a confession that you could not think of anything better to do with the model than hand the user a second, worse search bar and hope they know what to type into it.',
      },
      {
        type: 'p',
        text: 'The products that actually use a model well rarely look like they have a model at all. The intelligence is spread through the thing — in what it suggests, in what it quietly skips, in the shape of the next step it offers — not parked in a panel you have to go and talk to. The question I try to ask is not where do I put the AI, but what does this product do that is suddenly cheap now that a model exists, and was impossibly expensive before. The answers almost never look like a chat window.',
      },
      {
        type: 'quote',
        text: 'A model is not a feature you add. It is a new material you build with, and like any material it has a grain you either work along or fight.',
      },
      { type: 'h', text: 'Part of the thing, not bolted on' },
      {
        type: 'p',
        text: 'Guided is the clearest case I have built. It is a tutor for students, and the one design decision the whole thing rests on is that it asks rather than answers. A model will cheerfully hand a fourteen-year-old the finished solution to their homework, and that is exactly the thing a tutor must not do, because the understanding happens in the struggle you just skipped. So the model is not bolted on as an answer machine; the entire product is shaped around pointing it the other way — toward the question a good teacher would ask next. The AI is not a feature of Guided. It is the grain the product is cut along.',
      },
      {
        type: 'p',
        text: 'That is the difference I mean. Bolted-on AI leaves the product exactly as it was and adds a door marked "ask the robot." Woven-in AI changes what the product is for. It is more work, because you cannot treat the model as a black box at the edge of the system — you have to decide what it is allowed to do, what it must never do, and what the product does in its place when it refuses. But it is the only version that feels like one thing instead of two things sharing a screen.',
      },
      { type: 'h', text: 'Design for when it is wrong' },
      {
        type: 'p',
        text: 'A model is wrong sometimes. Not rarely, not in a way you can patch out — structurally, as a property of the thing. If your design only works when the model is right, you have not designed for a model at all; you have designed for an oracle and borrowed a model to play the part. The interesting work is almost entirely in the other case: the moment the output is confident and wrong, and a person is about to trust it.',
      },
      {
        type: 'p',
        text: 'So I design the wrong path first, before the happy one. What does the screen do when the answer is low-confidence? How does a person correct it without starting over? Where is the off-ramp back to something deterministic they can rely on? A model that can say "I am not sure" and hand control back is worth more than one that is right slightly more often and never flinches, because the first one is honest about its own shape and the second one will eventually betray someone quietly. The whole trick is to make the failure graceful and legible instead of invisible, so a person can catch it with you rather than discover it alone, later, when it has cost them something.',
      },
      { type: 'h', text: 'The seam between code and a model' },
      {
        type: 'p',
        text: 'The part I find most underrated is the seam — the join between the deterministic code you can reason about completely and the probabilistic core you cannot. Good AI products are not mostly model. They are mostly ordinary, boring, dependable code, with the model doing the one narrow thing only a model can do, fenced in tightly on both sides. The code decides what to ask and when. The model answers in its own uncertain way. Then the code checks, constrains, and shapes that answer back into something the rest of the system can treat as solid.',
      },
      {
        type: 'p',
        text: 'This is unglamorous and it is where most of the reliability lives. Validate the shape of what came back before you trust it. Keep the state that must be correct — a student’s progress, a record, anything a person depends on — in plain code and a real database, never implied inside a prompt. Let the model suggest; let deterministic code commit. Draw that line deliberately, write it down, and defend it, because the failure mode of a careless seam is a product that works beautifully in the demo and surprises you in production, which is the one place surprises are expensive.',
      },
      { type: 'h', text: 'The honesty this site already keeps' },
      {
        type: 'p',
        text: `There is a small, related honesty I hold myself to, and you can check it on this very site. Across the ${COMPONENT_COUNT} hand-built pieces here, several simulate a signal — a meter that leans after a level, an analyser that shows a spectrum — and every one of them says so on its own face: no audio, no microphone, a synthesised signal, a relative scale. None of them pretends to measure a world it never touched. That is the same discipline a model demands, turned down to a small component: be exactly as honest about what the thing is doing as you are proud of how it looks doing it.`,
      },
      {
        type: 'p',
        text: 'Build with the model, not around it. Not a panel you bolt to the side and point at, but a material you cut the product along — fenced by code you can trust, graceful in the moments it is wrong, and honest, always, about which parts are certain and which are a good guess. The model is the exciting part. The judgement about where to let it loose and where to hold it back is the actual job.',
      },
    ],
  },
  {
    slug: 'ship-then-refine',
    title: 'Ship, then refine',
    summary:
      'Why I put rough things in front of people early, and how the slow, quiet work of refinement is where the craft actually lives.',
    tag: 'Craft',
    status: 'published',
    date: '2026-11-21',
    plan: [
      'Why rough-but-real beats polished-but-late',
      'The slow work of refinement, and why it is where craft lives',
      'Telling which details are actually worth the sweat',
    ],
    body: [
      {
        type: 'p',
        text: 'There is a version of me that wants to hold everything back until it is perfect. Ship nothing until the corners are rounded, the copy is final, the motion is just so. I have learned not to trust that version. The things I am proudest of did not quietly become good in private and then appear, finished. They went out rough, in front of people, and got good in the open afterwards.',
      },
      {
        type: 'p',
        text: 'The instinct to polish first feels like care. Mostly it is fear wearing care’s clothes. A thing you never ship cannot be judged — and a thing you never ship also cannot teach you anything, because the only honest feedback is what happens when a real person meets it while trying to do a real task. Everything before that moment is a guess about a guess.',
      },
      {
        type: 'quote',
        text: 'Rough and real beats polished and late, because only the real version can tell you what is worth polishing.',
      },
      { type: 'h', text: 'Rough, but real' },
      {
        type: 'p',
        text: 'Rough does not mean broken. It means plain. I try to ship the smallest version that genuinely works end to end — the whole path a person actually walks, with nothing on it faked — even when it is unstyled and a little embarrassing. I sketch fast, and in code rather than on paper, because the things I most need to judge early are feel and timing, and those simply do not exist on a static mock. A picture of a screen tells you the layout. It tells you nothing about how a transition lands on a tired phone at the end of a long day.',
      },
      {
        type: 'p',
        text: 'The catch is that rough has a floor. A thing can look unfinished; it cannot be a lie. The one path has to really run, the empty states have to really say something, the thing has to survive being used in earnest and not just demoed down a happy track. Below that floor it is not a rough version of the product — it is a different, prettier product that happens to share its screenshots.',
      },
      { type: 'h', text: 'Refinement is the slow part, and it is the craft' },
      {
        type: 'p',
        text: 'Then comes the part nobody watches: the slow return, again and again, to something that already works, making it a little better each pass. The timing of a transition. The weight of a heading against the line beneath it. The few pixels of space that stop two things from feeling cramped. None of these is a feature. Added up, they are the whole difference between an interface that feels considered and one that merely functions.',
      },
      {
        type: 'p',
        text: 'This is unglamorous, and it is most of the job. Getting something to work is a weekend; getting it to feel right is the long tail of small decisions after that, and the long tail is the reason a thing reads as though someone cared. Refinement is also where a product stops being a demo and becomes something I would put my name on. A demo proves an idea is possible. The polish proves I meant it.',
      },
      { type: 'h', text: 'Which details are worth the sweat' },
      {
        type: 'p',
        text: 'Not every detail deserves the same attention, and pretending otherwise is just a slower way to ship nothing. Infinite polish is its own kind of avoidance — the busywork that feels like progress while the thing quietly fails to ship. So I try to spend the care where a person’s attention actually lands: the first screen, the control they touch most often, and the moment something goes wrong, which is exactly when a little grace matters most and is most often skipped.',
      },
      {
        type: 'p',
        text: 'The test I use is simple. Would a real person notice its absence? Nobody can name the weight of a heading, but a page with the wrong one feels cheap in a way they feel and cannot explain. Nobody praises a good loading state, but its absence reads as broken. Those are worth the hours. Meanwhile there are corners no one will ever reach, and those get to stay rough a while longer — honestly rough, on a list — rather than stealing the time the front door needs.',
      },
      { type: 'h', text: 'This site is the argument' },
      {
        type: 'p',
        text: `You are reading the method, not just a description of it. This portfolio shipped rough: public from the first commit, visibly unfinished on purpose, and refined in the open ever since — a little most days. The ${COMPONENT_COUNT} hand-built pieces here did not arrive polished. Most went up plain and got better in later commits you can read, in order, against the history. The refinement is not hidden behind the result; it is the result, laid out a step at a time.`,
      },
      {
        type: 'p',
        text: 'Ship, then refine. Not because the rough version is good enough — it usually is not — but because the shipping is the thing that makes the refining possible, and honest. You cannot sweat the details of something that does not exist yet. So build the real, plain version, put it where it can be used, and then do the slow, quiet work in full view. That order is the whole discipline.',
      },
    ],
  },
  {
    slug: 'motion-that-earns-its-place',
    title: 'Motion that earns its place',
    summary:
      'When an animation helps someone understand where they are, and when it is just noise. How I decide, and why every motion here respects reduced-motion.',
    tag: 'Craft',
    status: 'published',
    date: '2026-11-20',
    plan: [
      'The one question I ask before adding any animation',
      'Where motion genuinely helps: orientation, continuity, feedback',
      'Treating reduced-motion as a first-class path, not a fallback',
    ],
    body: [
      {
        type: 'p',
        text: 'This site has a lot of things that move. That is on purpose, and it is also the easiest thing in the world to get wrong. Motion is cheap to add and expensive to take back: a transition you ship is a transition someone has to sit through on every visit, whether or not it told them anything. So the hard part was never making things move. It was deciding what deserved to.',
      },
      {
        type: 'p',
        text: 'I have one question I ask before any animation stays. Not "does this look nice" — almost anything looks nice for the first three seconds. The question is narrower, and it is the whole discipline.',
      },
      {
        type: 'quote',
        text: 'Does this motion help someone understand where they are, or is it just me showing that I can animate?',
      },
      {
        type: 'p',
        text: 'If the honest answer is the second one, it comes out, however much work it was. That rule has killed plenty of effects I was proud of. It is the only reason a site with this much movement does not feel like a screensaver.',
      },
      { type: 'h', text: 'Where motion actually earns its keep' },
      {
        type: 'p',
        text: 'There are a few places where an animation is not decoration — it is information, and the page is genuinely worse without it. The first is orientation. When you open a panel, a menu, or a detail view, a short transition tells you where it came from and where it will go back to. Cut that to an instant swap and the new thing just appears, and for a beat you have to work out what happened. The motion is doing a job: it keeps you from getting lost.',
      },
      {
        type: 'p',
        text: 'The second is continuity. When one element becomes another — a card that grows into the page it links to, a filter pill that slides to the option you picked — tweening between the two states says "this is the same thing, in a new place" far more clearly than a cut ever could. Your eye follows the object instead of re-finding it. That is why so many of the transitions here are shared-element moves rather than fades: the fade is prettier, but the move is more honest about what is going on.',
      },
      {
        type: 'p',
        text: 'The third is feedback. A button that gives slightly under a press, a control that springs to the value you set, a thing that confirms it heard you — that is motion standing in for the physical response a screen cannot give you. It is the difference between an interface that feels alive and one that feels like it might be broken.',
      },
      {
        type: 'p',
        text: 'Orientation, continuity, feedback. If a piece of motion is not doing one of those three, it is probably noise, and I treat it as noise until it proves otherwise.',
      },
      { type: 'h', text: 'Reduced motion is a path, not an apology' },
      {
        type: 'p',
        text: 'Some people turn animation off at the operating-system level — because it makes them ill, because it distracts them, or simply because they prefer it. The browser hands that preference to the site as prefers-reduced-motion, and the lazy way to honour it is to bolt on a last-minute check that strips the movement and leaves a worse, half-considered version behind. I did not want a worse version for those readers. I wanted a different, equally finished one.',
      },
      {
        type: 'p',
        text: `So reduced motion is designed, not patched. Every animated component on this site reads that preference and has a deliberate still state: the thing that would have travelled is simply present, in its final place, composed rather than frozen. A list that would stagger in is just there. A trail that would chase the cursor lays down one calm arrangement instead of a dead panel. There are ${COMPONENT_COUNT} hand-built pieces in here, and the rule held for all of them, because it was part of building each one rather than a sweep at the end.`,
      },
      {
        type: 'p',
        text: 'You can check this the same way you can check everything else here: turn the preference on in your own settings and move around. Nothing should break, nothing should look unfinished. If it does, that is a bug, and I would rather hear about it than have you assume the stillness was the best I had.',
      },
      { type: 'h', text: 'The point' },
      {
        type: 'p',
        text: 'Good motion is invisible. You do not notice it working; you only notice its absence, in the small disorientation of a screen that jumps instead of moves. The goal was never to make a site that shows off how much it can animate. It was to make one where every bit of movement is pulling its weight — and where the version with no movement at all is just as considered as the one with all of it.',
      },
    ],
  },
  {
    slug: 'building-a-portfolio-in-the-open',
    title: 'Building this site in the open',
    summary:
      'This portfolio is public and grows a little each day. What it is like to build something continuously, in full view, and what that changes about how you work.',
    tag: 'Building in the open',
    status: 'published',
    date: '2026-11-19',
    plan: [
      'What changes when the commit history is part of the work',
      'Moving in small, daily, coherent steps instead of big drops',
      'The discipline of never pushing something broken to main',
    ],
    body: [
      {
        type: 'p',
        text: 'Most portfolios arrive finished. You see the polished result and none of the deciding, the discarding, the Tuesday where nothing worked. I wanted this one to be the opposite: public from the first commit, and visibly unfinished on purpose. The repository is open, the history is readable, and the site grows a little most days rather than landing fully formed. If you want to know how I work, you can read it line by line instead of taking my word for it.',
      },
      {
        type: 'p',
        text: 'That decision sounds small. It is not. Building in the open changes what the work is.',
      },
      { type: 'h', text: 'The commit history becomes part of the work' },
      {
        type: 'p',
        text: 'When the history is private, a commit is a save point — a note to yourself, written in the shorthand of someone who already knows what they meant. When the history is public, each commit is a sentence a stranger might read. So I write them as sentences. A message says what changed and, more importantly, why, in plain words, because the why is the part that is gone by next week if it is not written down.',
      },
      {
        type: 'p',
        text: 'This is slower, and I think it is worth it. The site is a claim about caring over the small moments. A commit log full of "wip" and "fix" would quietly contradict that claim. The log is not a byproduct of the work here; it is one of the surfaces, held to the same standard as the pages.',
      },
      { type: 'quote', text: 'If the site claims I sweat the details, the commit log cannot be the one place I stop.' },
      { type: 'h', text: 'Small steps, most days, instead of big drops' },
      {
        type: 'p',
        text: `The whole thing is built one coherent, self-contained improvement at a time. Not a weekend of frantic work and then a month of silence — a little, most days. A single new component. One page made better. A real polish pass on something that was almost right. The ${COMPONENT_COUNT} hand-built pieces in here did not arrive in a batch; they accumulated, the way anything real does.`,
      },
      {
        type: 'p',
        text: 'The constraint is the gift. Forcing every change to be small and complete means I cannot hide a half-finished idea inside a giant diff and promise to come back to it. Each step has to stand on its own: typed, building, and genuinely better than the state before it. It is a harder way to work than it looks, and it keeps me honest about what "done" means.',
      },
      {
        type: 'p',
        text: 'It also compounds. A page I would never have sat down to build in one sitting gets there anyway, a commit at a time. Momentum turns out to be cheaper to keep than to restart.',
      },
      { type: 'h', text: 'The main branch is never broken' },
      {
        type: 'p',
        text: 'There is one rule I do not bend: nothing lands on the main branch unless it type-checks and builds. The site is public and live, so a broken push is not a private embarrassment — it is the thing everyone sees. Strict TypeScript and a clean production build are the gate, every time, before anything ships.',
      },
      {
        type: 'p',
        text: 'That discipline is freeing rather than restricting. Because the trunk is always green, I can move quickly on top of it without fear. There is no dreaded integration day, no slow drift into a state nobody understands. The site you are reading is, at every moment, a version that actually works. The confidence to keep changing it comes directly from refusing to ever leave it broken.',
      },
      { type: 'h', text: 'Why bother' },
      {
        type: 'p',
        text: 'Working this way is an argument about craft. Finished things hide their making, and the making is where the real decisions live. By keeping this site unfinished in public — green, honest, and moving — the process becomes as legible as the result. You are not looking at a snapshot of what I can do. You are watching it happen, and you can check the receipts.',
      },
      {
        type: 'p',
        text: 'This note is itself part of that. It is the first finished piece of writing on the site, shipped the same way as everything else: small, in the open, on a branch that still builds. There will be more. You can watch them arrive.',
      },
    ],
  },
  {
    slug: 'a-tutor-that-asks-not-answers',
    title: 'A tutor that asks, not answers',
    summary:
      'The design idea behind Guided: why handing a student the answer short-circuits learning, and what it takes to build a tool that asks the right question instead.',
    tag: 'AI',
    status: 'planned',
    plan: [
      'Why the answer is often the least useful thing to hand a student',
      'Designing prompts that nudge toward understanding, not solve',
      'Staying curriculum-aware without becoming rigid',
    ],
  },
  {
    slug: 'one-backend-two-apps',
    title: 'One backend, two apps',
    summary:
      'Keeping a React web app and a native SwiftUI app honest with each other on a single shared backend, without the two ever quietly drifting apart.',
    tag: 'iOS',
    status: 'published',
    date: '2026-11-27',
    plan: [
      'Keeping a React web app and a SwiftUI app in step',
      'Where a shared Supabase schema helps, and where it leaks',
      'Catching drift between the two before anyone feels it',
    ],
    body: [
      {
        type: 'p',
        text: 'Guided runs on two front doors and one house. There is a React web app you open in a browser, and a native SwiftUI app you install on a phone, and underneath both of them is a single Supabase backend they share. From the outside that is invisible, which is exactly the point. A student on the web and a student on the phone are using the same product, not two products that happen to rhyme. Keeping it that way — genuinely one thing, seen through two different panes — is most of the work nobody sees.',
      },
      {
        type: 'p',
        text: 'The tempting shortcut is to build the web app, get it right, and then treat the iOS app as a port: a second rendering of the first, kept roughly in line by hand. It works for about a month. Then the two drift, because every change you make to one is a change you have to remember to make to the other, and memory is not an architecture. The honest version is harder and quieter: decide what the two clients are allowed to disagree about, and make everything else impossible to get out of sync in the first place.',
      },
      {
        type: 'quote',
        text: 'Two clients on one backend do not stay in step because you are careful. They stay in step because you made drifting the harder thing to do.',
      },
      { type: 'h', text: 'Two front doors, one house' },
      {
        type: 'p',
        text: 'A web app and a native app are not the same material. React leans on the DOM, the browser, a URL for every state; SwiftUI leans on the device, the navigation stack, the gestures a phone already knows. Try to make them identical and you fight both frameworks at once, and lose to each. So I do not. The surface is allowed — expected — to feel native to where it runs: the iOS app should behave like an iOS app, with the sheets and the back-swipes and the keyboard a phone user reaches for without thinking, and the web app should behave like the web, linkable and resizable and open in a dozen tabs at once. Sameness is not the goal. Continuity is.',
      },
      {
        type: 'p',
        text: 'What has to match is not the pixels but the meaning. The same account, the same progress, the same rules about what the product will and will not do. A student who starts a session on the laptop at the kitchen table and finishes it on the phone on the bus should never feel a seam. That continuity is not something the two clients negotiate between themselves. It comes from below, from the one place they both trust, and the design job is to push every fact that must agree down into that shared floor and keep it from creeping back up into either client, where a private copy of it could quietly rot.',
      },
      { type: 'h', text: 'Where a shared schema helps, and where it leaks' },
      {
        type: 'p',
        text: 'A shared backend earns its keep by being the single source of truth. The data model, the sign-in, the rules about who is allowed to see what — define them once, in Supabase, and both the web app and the iOS app read the same shape through the same door. When I add a field or tighten a permission, I am not making the change in two places and hoping they stay in agreement; I am making it in the one place both clients are already looking at. That is the part of one backend that genuinely holds the thing together, and it is worth a great deal.',
      },
      {
        type: 'p',
        text: 'But a shared schema is not a shared app, and pretending it is, is where the leaks begin. A database tells you the shape of the data; it does not tell you how a sheet should animate, when iOS should ask for a review, how the web should handle a deep link, or what the empty state says before a student has done anything at all. Those are client decisions, and they have to live in the client — not smuggled into the backend because it happened to be the one place both could reach. The seam I guard most carefully sits right here: the backend owns what is true, each client owns how it feels, and the moment feel starts leaking into the schema, or truth starts being re-decided inside a client, the two apps have begun to drift even though nothing visible has broken yet.',
      },
      { type: 'h', text: 'Catching drift before anyone feels it' },
      {
        type: 'p',
        text: 'Drift is quiet. Nothing crashes. One client simply starts to believe something slightly different from the other — an old assumption about a field, a rule enforced on the web but forgotten on the phone — and it stays invisible right up until a real person falls into the gap between them. By then it is a bug that is miserable to chase, because the fault is not really in either app; it is in the space between them that no single screen owns.',
      },
      {
        type: 'p',
        text: 'So I try to keep that space narrow and legible. Shared truth has exactly one home, and anything derived from it is derived on the spot, not stored a second time where the two copies can disagree — the same discipline I hold the small pieces of this very site to, where a readout is computed from its state rather than kept beside it, so the figure and the thing it describes can never tell two different stories. Types do a lot of the watching: the shape each client expects is written down, not assumed, so a change to the backend has somewhere concrete to break loudly instead of leaking in silence. And the rule that has saved me the most grief is the plainest one — when a fact matters, let the backend decide it and let both clients ask, rather than each remembering an answer that was only true last week.',
      },
      { type: 'h', text: 'Why it is worth the trouble' },
      {
        type: 'p',
        text: 'Building across web and native on one backend is more work than building either alone, and far more than building two apps that merely resemble each other. You carry two sets of framework instincts in your head at once, and you spend real effort on a seam that, done right, no one will ever notice. But that invisibility is the whole return. The product gets to be one thing with reach — able to meet a student wherever they are, on whatever is in their hand — instead of fracturing into two codebases that slowly tell different stories about the same account.',
      },
      {
        type: 'p',
        text: 'That is the range I care about most: not a list of technologies on a page, but the discipline of holding the web, the native app, and the data underneath in one head so the seams between them stay invisible. One backend, two apps, and a person who never has to know there were two.',
      },
    ],
  },
]

export const PUBLISHED_COUNT = NOTES.filter((n) => n.status === 'published').length
export const NOTE_COUNT = NOTES.length

/**
 * An honest reading-time estimate for a published piece, in whole minutes
 * (never below one). Counted from the real words in the body at ~200 wpm, so it
 * tracks the actual prose and cannot drift into a made-up figure. A note with
 * no body returns 0 — there is nothing to read yet.
 */
export function readingMinutes(note: Note): number {
  if (!note.body || note.body.length === 0) return 0
  const words = note.body.reduce(
    (sum, block) => sum + block.text.trim().split(/\s+/).filter(Boolean).length,
    0,
  )
  return Math.max(1, Math.round(words / 200))
}

/**
 * The published pieces, newest first. Dates are ISO (`YYYY-MM-DD`), so a plain
 * string compare sorts them correctly without parsing — the newest piece lands
 * at the head, which is exactly the one the Writing landing features.
 */
export const PUBLISHED_NOTES: Note[] = NOTES.filter((n) => n.status === 'published')
  .slice()
  .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))

/** The most recent published piece, if any — the featured essay on /writing. */
export const LATEST_PUBLISHED: Note | undefined = PUBLISHED_NOTES[0]

/**
 * The honest total reading time across every published piece, in whole minutes.
 * Summed from the real per-piece estimates (which count actual words), so it can
 * never drift into a made-up figure — it always reflects the prose that is up.
 */
export const TOTAL_READING_MINUTES: number = PUBLISHED_NOTES.reduce(
  (sum, n) => sum + readingMinutes(n),
  0,
)

/** How many distinct topics the published writing actually spans so far. */
export const TOPICS_COVERED: number = new Set(PUBLISHED_NOTES.map((n) => n.tag)).size

/** Find a note by slug, for the deep-linkable detail page. */
export function getNote(slug: string | undefined): Note | undefined {
  if (!slug) return undefined
  return NOTES.find((n) => n.slug === slug)
}

/**
 * The next note in reading order, wrapping around the list. Used for
 * "keep reading" navigation on a note's detail page.
 */
export function nextNote(slug: string): Note | undefined {
  const i = NOTES.findIndex((n) => n.slug === slug)
  if (i === -1) return undefined
  const next = NOTES[(i + 1) % NOTES.length]
  return next.slug === slug ? undefined : next
}

/** Other planned notes sharing a tag, excluding the given slug. */
export function relatedNotes(note: Note): Note[] {
  return NOTES.filter((n) => n.tag === note.tag && n.slug !== note.slug)
}
