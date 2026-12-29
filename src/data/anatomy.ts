// Single source for the /anatomy page — "read the source". The site keeps
// insisting the work is made, not assembled; this is where it proves it by
// putting a handful of real, hand-built components on the page beside their
// own source, pulled verbatim at build time. The whole premise is honesty, so
// nothing here is paraphrased: the `source` of every specimen is the exact file
// under `src/components`, imported with Vite's `?raw` suffix, and the live demo
// the page renders is that same component. If a component changes, the shown
// code changes with it — there is no second copy to drift.
//
// The notes are written from what the code actually does (its own comments and
// mechanics), never embellished. Keep this list to small, self-contained
// pieces: the point is that a reader can hold the whole thing in their head.

import gradientTextSrc from '../components/GradientText.tsx?raw'
import shinyTextSrc from '../components/ShinyText.tsx?raw'
import rotatingWordSrc from '../components/RotatingWord.tsx?raw'
import splitTextSrc from '../components/SplitText.tsx?raw'
import decryptedTextSrc from '../components/DecryptedText.tsx?raw'
import revealSrc from '../components/Reveal.tsx?raw'
import animatedCounterSrc from '../components/AnimatedCounter.tsx?raw'
import magneticButtonSrc from '../components/MagneticButton.tsx?raw'
import tiltCardSrc from '../components/TiltCard.tsx?raw'
import marqueeSrc from '../components/Marquee.tsx?raw'

export interface Specimen {
  /** Hash-friendly id; also the deep link, e.g. /anatomy#magnetic. */
  id: string
  /** Display name — the exported component. */
  name: string
  /** The real file it lives in, shown on the code header. */
  filename: string
  /** One line on what it is for. */
  tagline: string
  /** An honest paragraph on the key idea, drawn from the code itself. */
  note: string
  /** The single technique this specimen is the clearest example of. */
  idea: string
  /** Short technique tags. */
  tags: string[]
  /** The exact file text, imported verbatim at build time. */
  source: string
  /** 1-based lines to mark with a lime edge — the heart of the technique. */
  highlightLines?: number[]
}

export const SPECIMENS: Specimen[] = [
  {
    id: 'gradient',
    name: 'GradientText',
    filename: 'GradientText.tsx',
    tagline: 'A white-to-lime wash that drifts across display type.',
    idea: 'Clip a moving background to the glyphs.',
    note: 'Twelve lines, no JavaScript animation. A horizontal gradient is sized to twice the text width and background-clipped to the letters, so the letters show the gradient instead of a flat colour. A single CSS keyframe slides that oversized background sideways forever — the shimmer is the background moving under a fixed mask, not the text changing. The whole effect is one span and a className.',
    tags: ['background-clip', 'CSS keyframe', 'zero JS'],
    source: gradientTextSrc,
    highlightLines: [7, 8],
  },
  {
    id: 'shiny',
    name: 'ShinyText',
    filename: 'ShinyText.tsx',
    tagline: 'The quiet cousin — a band of light that passes over muted text.',
    idea: 'One gradient, two jobs: base tone and a travelling notch.',
    note: 'Where GradientText is a bold editorial wash, this is built for small runs — eyebrows, datelines, status lines. The muted base colour and the brighter highlight are two stops of one gradient with a long flat ramp and a tight bright notch; the same shine keyframe slides that notch through the text. Crucially, reduced motion does not freeze the sweep mid-stride — it returns early with plain muted text and no clip trickery at all, so the fallback is a different, simpler component, not a paused one.',
    tags: ['background-clip', 'reduced-motion', 'shared keyframe'],
    source: shinyTextSrc,
    highlightLines: [57, 58, 59, 60, 61],
  },
  {
    id: 'rotating',
    name: 'RotatingWord',
    filename: 'RotatingWord.tsx',
    tagline: 'Cycles phrases in place without ever leaving a blank frame.',
    idea: 'Overlap the enter and exit so the line is never empty.',
    note: 'The obvious version uses a wait-for-exit swap and flickers, because for one frame there is no word on screen. This one stacks the incoming and outgoing words in the same grid cell so they animate at the same time — the new word rises and sharpens as the old one lifts and blurs away. An invisible sizer holds the box to the widest phrase so the surrounding line never reflows, and the live word is mirrored into an aria-live region so a screen reader hears the change without the motion.',
    tags: ['AnimatePresence', 'layout stability', 'a11y'],
    source: rotatingWordSrc,
    highlightLines: [56, 57, 58],
  },
  {
    id: 'split',
    name: 'SplitText',
    filename: 'SplitText.tsx',
    tagline: 'The per-character entrance that opens almost every page.',
    idea: 'Release each glyph on a stagger, but keep whole words unbreakable.',
    note: 'The site\'s signature entrance — the same component drew the title at the top of this page. Each character is its own motion span that lifts half an em and fades in, but they are released on a stagger from one parent variant, so the glyphs arrive in sequence instead of all at once. Words are kept whole inside inline-block wrappers, so a line only ever wraps between words, never mid-word. The real string rides on the container as its accessible label and every split span is hidden from assistive tech, so a screen reader hears one clean line while the eye watches it assemble. Under reduced motion the finished line simply renders — no stagger, no loop.',
    tags: ['staggerChildren', 'word-safe wrap', 'a11y label'],
    source: splitTextSrc,
    highlightLines: [65, 68, 69],
  },
  {
    id: 'decrypted',
    name: 'DecryptedText',
    filename: 'DecryptedText.tsx',
    tagline: 'Text that resolves out of random glyphs, one character at a time.',
    idea: 'Reveal left to right while scrambling everything not yet reached.',
    note: 'Where SplitText moves finished letters into place, this resolves them out of noise. A timer scrambles the whole string from a fixed glyph set, then walks a reveal pointer left to right: every character before the pointer is already its true letter, everything after it keeps flickering, until the pointer passes the end and the real text locks in. It plays once when it scrolls into view and again on hover, so it reads as something you can re-trigger. Spaces stay spaces, never noise, so the word shape is legible the whole way through — and reduced motion skips straight to the final text.',
    tags: ['setInterval', 'reveal pointer', 'reduced-motion'],
    source: decryptedTextSrc,
    highlightLines: [34, 38, 39, 40],
  },
  {
    id: 'reveal',
    name: 'Reveal',
    filename: 'Reveal.tsx',
    tagline: 'The fade-and-lift that carries almost every section on the site.',
    idea: 'Animate once, on viewport entry, and get out of the way.',
    note: 'The quietest component here and the most used. It fades and lifts its children the first time they scroll into view and then never again — whileInView with once:true and a negative margin so the trigger fires a little before the element reaches the edge. An optional id passes straight through to the wrapper, so a single Reveal can double as a scroll-spy anchor target without adding a second element to the tree. Small surface, enormous reach.',
    tags: ['whileInView', 'once', 'composable'],
    source: revealSrc,
    highlightLines: [23, 24, 25],
  },
  {
    id: 'counter',
    name: 'AnimatedCounter',
    filename: 'AnimatedCounter.tsx',
    tagline: 'Counts up to a number the first time it is seen.',
    idea: 'Drive text content imperatively, off the render path.',
    note: 'A number ticking from zero would re-render on every frame if it lived in state. Instead this writes straight to the DOM node\'s textContent from Framer\'s animate loop, so React renders once and the tween runs outside reconciliation. It starts only when scrolled into view, runs once, and under reduced motion skips the tween entirely — snapping to the final value the moment it appears, so the figure is always readable, never withheld.',
    tags: ['imperative', 'useInView', 'reduced-motion'],
    source: animatedCounterSrc,
    highlightLines: [27, 28, 29, 30, 31, 32],
  },
  {
    id: 'magnetic',
    name: 'MagneticButton',
    filename: 'MagneticButton.tsx',
    tagline: 'A control that leans toward the cursor as it approaches.',
    idea: 'Spring a motion value toward an offset, not the raw pointer.',
    note: 'On pointer move it measures the cursor\'s distance from the element\'s centre, scales it down, and feeds that offset into a spring — so the element chases the cursor with weight and settles back when it leaves, instead of snapping. One detail earns its keep: it renders a real anchor when given an href and a real button otherwise, so a magnetic link and a magnetic action share the same feel without a caller ever reaching for a bare element.',
    tags: ['useSpring', 'motion values', 'correct element'],
    source: magneticButtonSrc,
    highlightLines: [21, 22, 23, 24],
  },
  {
    id: 'tilt',
    name: 'TiltCard',
    filename: 'TiltCard.tsx',
    tagline: 'A card that tilts in 3D toward the cursor, with a soft glare.',
    idea: 'Map pointer position to rotation and a moving highlight.',
    note: 'Two normalised pointer values (0 to 1 across the card) drive everything: they transform into spring-smoothed X and Y rotations under a transform perspective, and the same values place a radial glare that tracks the cursor across the surface. The content sits forward on the Z axis so it lifts off the card as it turns. Reduced motion is a clean early exit — no rotation, no glare, no perspective — leaving a plain bordered card that still highlights on hover.',
    tags: ['useTransform', '3D transform', 'reduced-motion'],
    source: tiltCardSrc,
    highlightLines: [8, 9, 10, 11],
  },
  {
    id: 'marquee',
    name: 'Marquee',
    filename: 'Marquee.tsx',
    tagline: 'A row that scrolls forever, with no visible seam.',
    idea: 'Render the track twice, so the loop point disappears.',
    note: 'The seam in a looping ticker is the jump when it restarts. This removes it by rendering its children twice, as two identical tracks laid side by side, both running the same thirty-second linear loop in step. Each track slides left by exactly its own width and repeats; because the copy trails precisely one track-width behind, it always occupies the space the first has just left, so the loop restarts on an identical frame and the eye never catches the reset. The duplicate carries aria-hidden, so assistive tech reads the content once rather than twice, and because both tracks share one hover-paused animation-play-state, the pointer stops them together. No JavaScript, no measuring — two divs and a single keyframe. Under reduced motion the site-wide guard collapses the animation to one instant frame, so the row comes to rest fully legible and never travels.',
    tags: ['duplicate track', 'pure CSS', 'pause on hover'],
    source: marqueeSrc,
    highlightLines: [7, 11, 12, 14],
  },
]

export const SPECIMEN_COUNT = SPECIMENS.length
