import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

// A playable piano — the keyboard instrument the sound family never had. Its
// neighbours each sound notes a different way and none of them is a keyboard:
// the ToneMatrix lights cells on a grid the playhead sweeps, the MusicBox drops
// pins off a turning cylinder, the Theremin glides one continuous tone through
// the air, the plucked String answers a single pluck. A piano is the plain
// opposite of all of them — a rack of discrete keys you press directly, as many
// at once as you like, and the thing worth building is that polyphony: a real
// chord, several voices ringing together and releasing on their own tails.
//
// The sound is honest WebAudio, built the house way the Theremin establishes —
// a single lazily-created AudioContext behind a class, never a bank of pre-baked
// samples. Each held key is its OWN voice: an oscillator through its own gain
// through a shared gentle low-pass that rounds the raw wave into something
// closer to a struck string, all summed into one master gain kept deliberately
// quiet. A voice has a real envelope — a near-instant attack so a key speaks the
// moment it is pressed, a slow decay toward a held sustain level while the key
// is down, and an exponential release when it lifts, so notes bloom and fade
// rather than clicking on and off. With the sustain pedal engaged the release
// stretches long, exactly as a damper lifted off the strings lets them ring.
//
// It is played three ways, and all of them are real. A pointer presses a key
// and, with the button held, slides across the others in a glissando (mouse);
// the computer keyboard maps the home rows to an octave the way every tracker
// and virtual piano has trained fingers to expect (A W S E D F T G Y H U J for
// C through B, the octave shiftable); and every key is a real button a screen
// reader can name and a keyboard can reach. Frequencies are the true
// equal-tempered pitches off the MIDI number, A4 = 440. Nothing sounds until the
// first gesture, which is what unlocks WebAudio in the browser.
//
// Under prefers-reduced-motion the keys still depress and still sound — that is
// direct manipulation, not decoration — but the springy transitions collapse to
// instant state changes and no key throws a glow trail.

const A4 = 440
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

// True equal-tempered frequency of a MIDI note. 69 is A4.
function freqOf(midi: number): number {
  return A4 * 2 ** ((midi - 69) / 12)
}

// Human name of a MIDI note, e.g. 60 -> "C4".
function nameOf(midi: number): string {
  return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1)
}

// The white/black pattern inside one octave. Whites are the natural notes;
// each black sits just above the white whose semitone is one lower.
const WHITE_SEMIS = [0, 2, 4, 5, 7, 9, 11] // C D E F G A B
const BLACK_SEMIS = [1, 3, 6, 8, 10] // C# D# F# G# A#
// Which white's semitone each black sits above (its lower neighbour).
const BLACK_BELOW: Record<number, number> = { 1: 0, 3: 2, 6: 5, 8: 7, 10: 9 }

type Wave = 'sine' | 'triangle' | 'sawtooth'
const WAVES: { id: Wave; label: string }[] = [
  { id: 'triangle', label: 'Soft' },
  { id: 'sine', label: 'Pure' },
  { id: 'sawtooth', label: 'Bright' },
]

// The classic two-row keyboard mapping, offsets in semitones from the keyboard's
// base octave. Lower home row carries the whites, the number/QWERTY row the
// blacks, so A..J walks C..B with W E T Y U as the sharps between.
const KEY_OFFSET: Record<string, number> = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15,
}

const MASTER = 0.16 // ceiling on the summed output, kept gentle for chords
const ATTACK = 0.006 // s — a key speaks at once
const DECAY = 0.9 // s — settle toward the sustain level while held
const SUSTAIN = 0.55 // fraction of peak a held key rings at
const RELEASE = 0.22 // s — tail when a key lifts
const PEDAL_RELEASE = 1.6 // s — the damper lifted: a long ring

// One sounding voice: oscillator -> gain, created on noteOn and torn down after
// its release tail. The low-pass and master gain are shared across voices.
interface Voice {
  osc: OscillatorNode
  gain: GainNode
  stop: (pedal: boolean) => void
}

// The instrument's audio side, kept entirely out of React render. One context,
// one shared low-pass + master gain, and a live map of held voices by MIDI note.
class Synth {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private filter: BiquadFilterNode | null = null
  private wave: Wave = 'triangle'
  private voices = new Map<number, Voice>()

  setWave(w: Wave) {
    this.wave = w
  }

  private ensure(): boolean {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return false
      if (!this.ctx) {
        this.ctx = new AC()
        this.master = this.ctx.createGain()
        this.master.gain.value = MASTER
        this.filter = this.ctx.createBiquadFilter()
        this.filter.type = 'lowpass'
        this.filter.frequency.value = 2600 // round off the raw wave's edge
        this.filter.Q.value = 0.3
        this.filter.connect(this.master).connect(this.ctx.destination)
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return true
    } catch {
      this.ctx = null
      this.master = null
      this.filter = null
      return false
    }
  }

  // Press a note. Re-pressing a held note restarts it so a repeated key speaks.
  noteOn(midi: number) {
    if (!this.ensure() || !this.ctx || !this.filter) return
    this.voices.get(midi)?.stop(false)
    const ctx = this.ctx
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = this.wave
    osc.frequency.setValueAtTime(freqOf(midi), now)
    // Per-voice peak eases down as more keys ring, so a full chord stays gentle.
    const peak = 0.9 / Math.max(1, Math.sqrt(this.voices.size + 1))
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(peak, now + ATTACK)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * SUSTAIN), now + ATTACK + DECAY)
    osc.connect(gain).connect(this.filter)
    osc.start(now)
    let released = false
    const voice: Voice = {
      osc,
      gain,
      stop: (pedal: boolean) => {
        if (released) return
        released = true
        const t = ctx.currentTime
        const rel = pedal ? PEDAL_RELEASE : RELEASE
        gain.gain.cancelScheduledValues(t)
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + rel)
        osc.stop(t + rel + 0.05)
        osc.onended = () => {
          try {
            gain.disconnect()
          } catch {
            /* already gone */
          }
        }
      },
    }
    this.voices.set(midi, voice)
  }

  // Lift a note. `pedal` stretches the release into a long ring.
  noteOff(midi: number, pedal: boolean) {
    const v = this.voices.get(midi)
    if (!v) return
    v.stop(pedal)
    this.voices.delete(midi)
  }

  close() {
    this.voices.forEach((v) => v.stop(false))
    this.voices.clear()
    try {
      void this.ctx?.close()
    } catch {
      /* ignore */
    }
    this.ctx = null
    this.master = null
    this.filter = null
  }
}

interface KeyModel {
  midi: number
  name: string
  black: boolean
  /** Left edge (whites) or centre (blacks) as a percentage of the board width. */
  pos: number
}

export function Piano({
  className = '',
  octaves = 2,
  startOctave = 4,
}: {
  className?: string
  octaves?: number
  startOctave?: number
}) {
  const reduce = useReducedMotion()
  const [wave, setWave] = useState<Wave>('triangle')
  const [pedal, setPedal] = useState(false)
  const [labels, setLabels] = useState(false)
  const [kbOctave, setKbOctave] = useState(startOctave)
  const [active, setActive] = useState<ReadonlySet<number>>(() => new Set())
  const [last, setLast] = useState<string>('')

  const synthRef = useRef<Synth | null>(null)
  if (!synthRef.current) synthRef.current = new Synth()
  const pedalRef = useRef(pedal)
  pedalRef.current = pedal
  const pointerDown = useRef(false)
  const pointerNote = useRef<number | null>(null)

  useEffect(() => {
    synthRef.current?.setWave(wave)
  }, [wave])
  useEffect(() => () => synthRef.current?.close(), [])

  // Build the key layout once per range. Whites laid out evenly; each black
  // pinned to the seam above its lower-neighbour white.
  const { keys, whiteCount } = useMemo(() => {
    const whites: KeyModel[] = []
    const blacks: KeyModel[] = []
    for (let o = 0; o < octaves; o++) {
      const base = 12 * (startOctave + 1 + o) // MIDI of this octave's C
      for (const s of WHITE_SEMIS) {
        const midi = base + s
        whites.push({ midi, name: nameOf(midi), black: false, pos: 0 })
      }
    }
    // One extra top C so the board closes on a white key, like a real keyboard.
    const topC = 12 * (startOctave + 1 + octaves)
    whites.push({ midi: topC, name: nameOf(topC), black: false, pos: 0 })

    const total = whites.length
    whites.forEach((k, i) => {
      k.pos = (i / total) * 100
    })
    const wWidth = 100 / total
    // Map a white's MIDI to its index so blacks can find their seam.
    const whiteIndex = new Map(whites.map((k, i) => [k.midi, i]))
    for (let o = 0; o < octaves; o++) {
      const base = 12 * (startOctave + 1 + o)
      for (const s of BLACK_SEMIS) {
        const midi = base + s
        const lower = base + BLACK_BELOW[s]
        const li = whiteIndex.get(lower)
        if (li == null) continue
        blacks.push({ midi, name: nameOf(midi), black: true, pos: (li + 1) * wWidth })
      }
    }
    return { keys: [...whites, ...blacks], whiteCount: total }
  }, [octaves, startOctave])

  const midiRange = useMemo(() => {
    const ms = keys.map((k) => k.midi)
    return { min: Math.min(...ms), max: Math.max(...ms) }
  }, [keys])

  const press = useCallback((midi: number) => {
    synthRef.current?.noteOn(midi)
    setActive((prev) => {
      if (prev.has(midi)) return prev
      const next = new Set(prev)
      next.add(midi)
      return next
    })
    setLast(nameOf(midi))
  }, [])

  const lift = useCallback((midi: number) => {
    synthRef.current?.noteOff(midi, pedalRef.current)
    setActive((prev) => {
      if (!prev.has(midi)) return prev
      const next = new Set(prev)
      next.delete(midi)
      return next
    })
  }, [])

  // Pointer play. No pointer capture, so entering a sibling key mid-drag fires
  // and lets the mouse glissando across the board; the lower-neighbour note is
  // lifted as a new one sounds so only one pointer voice rings at a time.
  const onKeyPointerDown = useCallback(
    (midi: number) => (e: React.PointerEvent) => {
      e.preventDefault()
      pointerDown.current = true
      pointerNote.current = midi
      press(midi)
    },
    [press],
  )
  const onKeyPointerEnter = useCallback(
    (midi: number) => (e: React.PointerEvent) => {
      if (!pointerDown.current || e.pointerType === 'touch') return
      if (pointerNote.current != null && pointerNote.current !== midi) lift(pointerNote.current)
      pointerNote.current = midi
      press(midi)
    },
    [press, lift],
  )
  const onKeyPointerLeave = useCallback(
    (midi: number) => (e: React.PointerEvent) => {
      // On touch a key holds until lift; on mouse-drag the glissando moves on.
      if (e.pointerType === 'touch' || !pointerDown.current) return
      if (pointerNote.current === midi) lift(midi)
    },
    [lift],
  )
  const onKeyPointerUp = useCallback(
    (midi: number) => () => {
      pointerDown.current = false
      if (pointerNote.current != null) lift(pointerNote.current)
      else lift(midi)
      pointerNote.current = null
    },
    [lift],
  )

  // A pointerup anywhere ends a drag, even off the board.
  useEffect(() => {
    const up = () => {
      if (!pointerDown.current) return
      pointerDown.current = false
      if (pointerNote.current != null) {
        lift(pointerNote.current)
        pointerNote.current = null
      }
    }
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [lift])

  // Computer-keyboard play, live only while the board (or a control in it) holds
  // focus. A held-keys set swallows auto-repeat so a sustained key is one voice.
  const held = useRef<Set<string>>(new Set())
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === ' ') {
        e.preventDefault()
        setPedal((p) => !p)
        return
      }
      if (k === 'arrowleft') {
        e.preventDefault()
        setKbOctave((o) => Math.max(0, o - 1))
        return
      }
      if (k === 'arrowright') {
        e.preventDefault()
        setKbOctave((o) => Math.min(8, o + 1))
        return
      }
      const off = KEY_OFFSET[k]
      if (off == null || e.repeat || held.current.has(k)) return
      const midi = 12 * (kbOctave + 1) + off
      if (midi < midiRange.min || midi > midiRange.max) return
      held.current.add(k)
      press(midi)
    },
    [kbOctave, midiRange, press],
  )
  const onKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      const k = e.key.toLowerCase()
      const off = KEY_OFFSET[k]
      if (off == null || !held.current.has(k)) return
      held.current.delete(k)
      lift(12 * (kbOctave + 1) + off)
    },
    [kbOctave, lift],
  )
  // Lifting focus silences anything the computer keyboard was holding.
  const onBlur = useCallback(() => {
    held.current.forEach((k) => {
      const off = KEY_OFFSET[k]
      if (off != null) lift(12 * (kbOctave + 1) + off)
    })
    held.current.clear()
  }, [kbOctave, lift])

  const whites = keys.filter((k) => !k.black)
  const blacks = keys.filter((k) => k.black)
  const wWidth = 100 / whiteCount
  const trans = reduce ? 'none' : 'transform 90ms ease, box-shadow 160ms ease, background 160ms ease'

  return (
    <div className={`flex w-full flex-col gap-5 ${className}`}>
      {/* THE KEYBOARD */}
      <div
        role="group"
        aria-label="Piano keyboard. Click keys, or use the letter keys A through J to play."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={onBlur}
        className="relative h-52 w-full touch-none select-none overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-black/40 p-3 outline-none focus-visible:ring-2 focus-visible:ring-[#DCF87C]/60 sm:h-60"
      >
        <div className="relative h-full w-full">
          {/* White keys — the layer everything else sits over. */}
          {whites.map((k) => {
            const on = active.has(k.midi)
            return (
              <button
                key={k.midi}
                type="button"
                tabIndex={-1}
                aria-label={k.name}
                aria-pressed={on}
                onPointerDown={onKeyPointerDown(k.midi)}
                onPointerEnter={onKeyPointerEnter(k.midi)}
                onPointerLeave={onKeyPointerLeave(k.midi)}
                onPointerUp={onKeyPointerUp(k.midi)}
                className="absolute bottom-0 top-0 flex items-end justify-center rounded-b-lg border border-black/40 pb-2"
                style={{
                  left: `${k.pos}%`,
                  width: `${wWidth}%`,
                  transition: trans,
                  transform: on ? 'translateY(3px)' : 'none',
                  background: on
                    ? 'linear-gradient(to bottom, #eaffb0, #cdf06a)'
                    : 'linear-gradient(to bottom, #f6f7f4, #d7dace)',
                  boxShadow: on
                    ? '0 0 22px rgba(220,248,124,0.55), inset 0 -6px 10px rgba(150,170,90,0.35)'
                    : 'inset 0 -8px 10px rgba(0,0,0,0.12)',
                }}
              >
                {(labels || k.midi % 12 === 0) && (
                  <span
                    className="pointer-events-none text-[10px] font-semibold tabular-nums"
                    style={{ color: on ? 'rgba(20,30,0,0.7)' : 'rgba(30,35,25,0.4)' }}
                  >
                    {k.name}
                  </span>
                )}
              </button>
            )
          })}

          {/* Black keys — raised over the seams between whites. */}
          {blacks.map((k) => {
            const on = active.has(k.midi)
            const bw = wWidth * 0.62
            return (
              <button
                key={k.midi}
                type="button"
                tabIndex={-1}
                aria-label={k.name}
                aria-pressed={on}
                onPointerDown={onKeyPointerDown(k.midi)}
                onPointerEnter={onKeyPointerEnter(k.midi)}
                onPointerLeave={onKeyPointerLeave(k.midi)}
                onPointerUp={onKeyPointerUp(k.midi)}
                className="absolute top-0 z-10 flex items-end justify-center rounded-b-md pb-1.5"
                style={{
                  left: `${k.pos}%`,
                  width: `${bw}%`,
                  height: '62%',
                  marginLeft: `-${bw / 2}%`,
                  transition: trans,
                  transform: on ? 'translateY(2px)' : 'none',
                  background: on
                    ? 'linear-gradient(to bottom, #b6d85a, #80a235)'
                    : 'linear-gradient(to bottom, #2a2d2f, #0b0d0e)',
                  boxShadow: on
                    ? '0 0 18px rgba(220,248,124,0.6), inset 0 -4px 6px rgba(0,0,0,0.5)'
                    : '0 3px 6px rgba(0,0,0,0.6), inset 0 -4px 6px rgba(0,0,0,0.5)',
                  border: '1px solid rgba(0,0,0,0.6)',
                }}
              >
                {labels && (
                  <span
                    className="pointer-events-none text-[9px] font-semibold"
                    style={{ color: on ? 'rgba(20,30,0,0.8)' : 'rgba(255,255,255,0.4)' }}
                  >
                    {k.name.replace(/\d/, '')}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* CONTROLS */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-white/10 p-1">
          {WAVES.map((w) => {
            const sel = w.id === wave
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setWave(w.id)}
                aria-pressed={sel}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  sel ? 'bg-white/90 text-[#0a0c0e]' : 'text-white/55 hover:text-white'
                }`}
              >
                {w.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => setPedal((p) => !p)}
          aria-pressed={pedal}
          className={`rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
            pedal ? 'border-[#DCF87C]/60 text-[#DCF87C]' : 'border-white/15 text-white/60 hover:border-[#DCF87C]/40 hover:text-white'
          }`}
        >
          Sustain
        </button>

        <button
          type="button"
          onClick={() => setLabels((l) => !l)}
          aria-pressed={labels}
          className={`rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
            labels ? 'border-[#DCF87C]/60 text-[#DCF87C]' : 'border-white/15 text-white/60 hover:border-[#DCF87C]/40 hover:text-white'
          }`}
        >
          Note names
        </button>

        <div className="flex items-center gap-1 rounded-full border border-white/10 p-1">
          <button
            type="button"
            onClick={() => setKbOctave((o) => Math.max(0, o - 1))}
            aria-label="Shift the typing-keyboard octave down"
            className="rounded-full px-3 py-1.5 text-sm font-semibold text-white/60 transition-colors hover:text-white"
          >
            &minus;
          </button>
          <span className="px-1 text-xs font-medium tabular-nums text-white/45">Keys&nbsp;C{kbOctave}</span>
          <button
            type="button"
            onClick={() => setKbOctave((o) => Math.min(8, o + 1))}
            aria-label="Shift the typing-keyboard octave up"
            className="rounded-full px-3 py-1.5 text-sm font-semibold text-white/60 transition-colors hover:text-white"
          >
            +
          </button>
        </div>

        <span className="ml-auto font-display text-xl font-bold tabular-nums text-white/85">
          {last || '--'}
        </span>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {last ? `Played ${last}` : 'Piano ready'}
        {pedal ? ', sustain on' : ''}
      </p>
    </div>
  )
}
