// The colour of Berlin light through the day, as a palette the ambient Aurora
// can wear. The site already tells the time in Berlin in several places (the
// hero status, the contact page, the whole /berlin page); this lets the
// backdrop quietly agree with them — cool and dim in the small hours, warm at
// dawn, bright and green at midday, amber through golden hour, violet at dusk.
// It is a felt shift, not a clock: the blobs are blurred to 140px and sit at
// low single-digit-percent opacity, so the change rewards attention without
// ever competing with the type on top of it.
//
// The one fixed point is the brand: the lime anchor blob is always lime, only
// its intensity breathes with the daylight, so the site never stops looking
// like itself whatever hour it loads at.

type RGB = readonly [number, number, number]

interface Keyframe {
  /** Berlin hour, 0..24. */
  h: number
  /** The two wandering blobs' hues at this hour. */
  b: RGB
  c: RGB
  /** Overall brightness of the field, 0..1 — lower at night. */
  intensity: number
}

// Sorted by hour, wrapping: the 24:00 frame repeats the 00:00 frame so the
// interpolation is continuous across midnight.
const KEYFRAMES: readonly Keyframe[] = [
  { h: 0, b: [120, 110, 230], c: [60, 90, 180], intensity: 0.45 }, // deep night — indigo over blue
  { h: 5.5, b: [240, 150, 150], c: [150, 120, 210], intensity: 0.62 }, // dawn — rose + violet
  { h: 8, b: [120, 220, 170], c: [70, 160, 230], intensity: 0.9 }, // morning — emerald + sky
  { h: 13, b: [90, 215, 175], c: [70, 175, 240], intensity: 1.0 }, // midday — the brightest green/blue
  { h: 17, b: [160, 215, 150], c: [90, 195, 180], intensity: 0.92 }, // afternoon — softening greens
  { h: 19.5, b: [245, 180, 110], c: [225, 130, 150], intensity: 0.8 }, // golden hour — amber + rose
  { h: 21, b: [190, 120, 205], c: [100, 100, 210], intensity: 0.62 }, // dusk — magenta into indigo
  { h: 24, b: [120, 110, 230], c: [60, 90, 180], intensity: 0.45 }, // wrap == 00:00
]

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const mix = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(lerp(a[0], b[0], t)),
  Math.round(lerp(a[1], b[1], t)),
  Math.round(lerp(a[2], b[2], t)),
]

export interface AuroraPalette {
  /** Brand lime anchor — always lime, intensity-modulated. */
  a: string
  /** The two time-of-day blobs, as ready-to-use rgba() strings. */
  b: string
  c: string
}

/**
 * The ambient palette for a given Berlin hour (0..24, fractional). Returns three
 * rgba() strings whose alphas stay in the same low range the backdrop has always
 * used (~0.05–0.19), so only the hue and a little brightness move — never enough
 * to turn the field into a solid wash.
 */
export function auroraPalette(hour: number): AuroraPalette {
  const h = ((hour % 24) + 24) % 24
  let i = 0
  while (i < KEYFRAMES.length - 2 && h > KEYFRAMES[i + 1].h) i++
  const k0 = KEYFRAMES[i]
  const k1 = KEYFRAMES[i + 1]
  const span = k1.h - k0.h
  const t = span === 0 ? 0 : (h - k0.h) / span
  const b = mix(k0.b, k1.b, t)
  const c = mix(k0.c, k1.c, t)
  const intensity = lerp(k0.intensity, k1.intensity, t)
  return {
    a: `rgba(220, 248, 124, ${(0.12 + 0.07 * intensity).toFixed(3)})`,
    b: `rgba(${b[0]}, ${b[1]}, ${b[2]}, ${(0.06 + 0.08 * intensity).toFixed(3)})`,
    c: `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(0.05 + 0.07 * intensity).toFixed(3)})`,
  }
}

/**
 * The current fractional hour (0..24) on the Europe/Berlin wall clock, read
 * through Intl so it is correct whatever timezone the visitor is in and across
 * daylight saving. Pass a Date for tests; defaults to now.
 */
export function berlinFractionalHour(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now)
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? '0')
  // en-GB with hour12:false can render midnight as "24"; fold it back to 0.
  const hh = read('hour') % 24
  return hh + read('minute') / 60 + read('second') / 3600
}
