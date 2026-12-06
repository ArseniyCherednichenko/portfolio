import { useCallback, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

// A kalimba — the African thumb piano, a lamellophone: a rack of tuned metal
// tongues clamped over a bridge on a wooden board, each sounded by plucking its
// free tip with a thumbnail. It is the plucked, discrete sibling of this music
// corner: where the Piano presses a rack of struck strings and the String
// answers a single pluck, the kalimba is many short bars you pluck directly, and
// the thing worth building honestly is its one true oddity of layout — the tines
// are not in pitch order. The lowest, longest tongue sits in the MIDDLE, and the
// scale climbs alternately outward, right then left, so a run up the notes
// zig-zags away from the centre and the board makes a shallow V of lengths. That
// centre-out tuning is the real instrument's, and the whole character of playing
// one comes from it.
//
// The pitch is honest too. The tines are a C-major scale in equal temperament
// off the true MIDI frequencies (A4 = 440), and a tongue's drawn length tracks
// its pitch the way a real cantilever does — higher note, shorter bar — so the
// length you see is the pitch you hear, long bars low in the middle. A pluck is
// one WebAudio voice: a triangle at the note's frequency with a bright, slightly
// inharmonic sine partial for the metal, under a fast attack and an exponential
// ring-down whose length eases with pitch, so the high tongues tick and the low
// ones hum. Nothing sounds until the first pluck, the gesture that unlocks audio,
// and a sound toggle mutes it while the tine still answers to the eye.
//
// Played three ways: press a tongue to pluck it; press and drag across the rack
// to strum a glissando, the cell under the pointer resolved each move so it works
// the same under a mouse or a finger; or focus a tongue and walk the arrow keys
// across the rack, Enter or Space to pluck. Every tongue is a real button a
// screen reader names, and a live region reads the note. Under reduced motion the
// tongues do not wobble — a plucked one simply flares and fades — so the toy
// stays fully playable without any travel.

// --- tuning ------------------------------------------------------------------

const N = 11 // tines
const BASE_MIDI = 60 // C4 — the lowest tongue, which sits in the centre
const MAJOR = [0, 2, 4, 5, 7, 9, 11] // C-major scale, semitones from the tonic
const LETTERS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

/** Equal-tempered frequency of a MIDI note. 69 is A4 = 440 Hz. */
function freqOf(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

/** The MIDI note for the pitch at scale index i (0 = tonic, climbing). */
function midiAt(i: number): number {
  return BASE_MIDI + Math.floor(i / 7) * 12 + MAJOR[i % 7]
}

// --- audio -------------------------------------------------------------------

const MASTER = 0.42

// The sound side, kept out of React render: one lazily-built context, a shared
// low-pass and master gain, and a one-shot voice per pluck that rings and tears
// itself down on its own tail. A kalimba is plucked, never held, so there is no
// note-off to track.
class Lamellophone {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private filter: BiquadFilterNode | null = null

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
        this.filter.frequency.value = 5200
        this.filter.Q.value = 0.4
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

  pluck(freq: number): void {
    if (!this.ensure() || !this.ctx || !this.filter) return
    const ctx = this.ctx
    const now = ctx.currentTime
    // Ring-down eases with pitch: low tongues hum, high ones tick.
    const decay = Math.min(2.4, Math.max(0.75, 2.3 - (freq - 260) / 420))

    // Fundamental.
    const o1 = ctx.createOscillator()
    const g1 = ctx.createGain()
    o1.type = 'triangle'
    o1.frequency.setValueAtTime(freq, now)
    g1.gain.setValueAtTime(0.0001, now)
    g1.gain.exponentialRampToValueAtTime(0.6, now + 0.004)
    g1.gain.exponentialRampToValueAtTime(0.0001, now + decay)
    o1.connect(g1).connect(this.filter)

    // A bright, slightly inharmonic partial — the metal in the tongue. It is
    // quieter and dies first, the way the overtones of a struck bar do.
    const o2 = ctx.createOscillator()
    const g2 = ctx.createGain()
    o2.type = 'sine'
    o2.frequency.setValueAtTime(freq * 4.18, now)
    g2.gain.setValueAtTime(0.0001, now)
    g2.gain.exponentialRampToValueAtTime(0.16, now + 0.003)
    g2.gain.exponentialRampToValueAtTime(0.0001, now + decay * 0.4)
    o2.connect(g2).connect(this.filter)

    o1.start(now)
    o2.start(now)
    o1.stop(now + decay + 0.06)
    o2.stop(now + decay * 0.4 + 0.06)
    o1.onended = () => {
      try {
        g1.disconnect()
        g2.disconnect()
      } catch {
        /* already gone */
      }
    }
  }
}

// --- geometry ----------------------------------------------------------------

const VB_W = 560
const VB_H = 360
const PAD = 34 // board inset from the viewBox edge
const BRIDGE_Y = 96 // where every tongue is clamped
const TINE_W = 26
const LEN_LONG = 232 // centre (lowest) tongue
const LEN_SHORT = 150 // edge (highest) tongues

interface Tine {
  col: number // physical left-to-right position, 0..N-1
  midi: number
  freq: number
  name: string // e.g. "C4"
  letter: string // e.g. "C"
  octave: number
  len: number
  x: number // left edge of the tongue
  cx: number // centre x of the column
  slotW: number
}

// --- component ---------------------------------------------------------------

export function Kalimba({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion()
  const synthRef = useRef<Lamellophone | null>(null)
  if (synthRef.current === null) synthRef.current = new Lamellophone()

  const [soundOn, setSoundOn] = useState(true)
  const [last, setLast] = useState<string | null>(null)

  const center = Math.floor(N / 2)
  const [focusCol, setFocusCol] = useState(center)
  const [kbFocused, setKbFocused] = useState(false)

  const tineRefs = useRef<(SVGGElement | null)[]>([])
  const glowRefs = useRef<(SVGRectElement | null)[]>([])
  const hitRefs = useRef<(SVGRectElement | null)[]>([])
  const strumCol = useRef<number | null>(null)

  // Build the centre-out layout once: pitch index p is placed at the centre for
  // p = 0 and then alternates outward, odd pitches to the right, even to the
  // left. That mapping — not pitch order — is the kalimba's signature.
  const tines = useMemo<Tine[]>(() => {
    const usable = VB_W - PAD * 2
    const slotW = usable / N
    const byCol: Tine[] = new Array(N)
    for (let p = 0; p < N; p++) {
      const offset = Math.ceil(p / 2)
      const col = p % 2 === 1 ? center + offset : center - offset
      const midi = midiAt(p)
      const cx = PAD + col * slotW + slotW / 2
      const t = p / (N - 1) // 0 lowest .. 1 highest
      byCol[col] = {
        col,
        midi,
        freq: freqOf(midi),
        name: `${LETTERS[midi % 12]}${Math.floor(midi / 12) - 1}`,
        letter: LETTERS[midi % 12],
        octave: Math.floor(midi / 12) - 1,
        len: LEN_LONG - t * (LEN_LONG - LEN_SHORT),
        x: cx - TINE_W / 2,
        cx,
        slotW,
      }
    }
    return byCol
  }, [center])

  const animate = useCallback(
    (col: number) => {
      const g = tineRefs.current[col]
      const glow = glowRefs.current[col]
      if (glow) {
        try {
          glow.animate(
            [{ opacity: 0.92 }, { opacity: 0 }],
            { duration: reduce ? 320 : 560, easing: 'ease-out' },
          )
        } catch {
          /* WAAPI unsupported — visual feedback is optional */
        }
      }
      if (g && !reduce) {
        try {
          g.animate(
            [
              { transform: 'rotate(0deg)' },
              { transform: 'rotate(2.6deg)' },
              { transform: 'rotate(-2.0deg)' },
              { transform: 'rotate(1.4deg)' },
              { transform: 'rotate(-0.9deg)' },
              { transform: 'rotate(0.5deg)' },
              { transform: 'rotate(0deg)' },
            ],
            { duration: 680, easing: 'ease-out' },
          )
        } catch {
          /* ignore */
        }
      }
    },
    [reduce],
  )

  const pluck = useCallback(
    (col: number) => {
      const t = tines[col]
      if (!t) return
      if (soundOn) synthRef.current?.pluck(t.freq)
      animate(col)
      setLast(t.name)
    },
    [tines, soundOn, animate],
  )

  const colFromEvent = useCallback((clientX: number, clientY: number): number | null => {
    const el = document.elementFromPoint(clientX, clientY)
    if (!el) return null
    const hit = (el as Element).closest('[data-kalimba-col]')
    if (!hit) return null
    const raw = hit.getAttribute('data-kalimba-col')
    if (raw === null) return null
    const n = Number(raw)
    return Number.isFinite(n) ? n : null
  }, [])

  const onPointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const col = colFromEvent(e.clientX, e.clientY)
      if (col === null) return
      e.preventDefault()
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        /* capture unsupported */
      }
      strumCol.current = col
      pluck(col)
    },
    [colFromEvent, pluck],
  )

  const onPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (strumCol.current === null) return
      const col = colFromEvent(e.clientX, e.clientY)
      if (col === null || col === strumCol.current) return
      strumCol.current = col
      pluck(col)
    },
    [colFromEvent, pluck],
  )

  const endStrum = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    strumCol.current = null
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }, [])

  const moveFocus = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(N - 1, next))
    setFocusCol(clamped)
    hitRefs.current[clamped]?.focus()
  }, [])

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<SVGRectElement>, col: number) => {
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          e.preventDefault()
          moveFocus(col + 1)
          break
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault()
          moveFocus(col - 1)
          break
        case 'Home':
          e.preventDefault()
          moveFocus(0)
          break
        case 'End':
          e.preventDefault()
          moveFocus(N - 1)
          break
        case 'Enter':
        case ' ':
          e.preventDefault()
          pluck(col)
          break
        default:
          break
      }
    },
    [moveFocus, pluck],
  )

  return (
    <div className={`mx-auto w-full max-w-[560px] ${className}`}>
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="w-full select-none"
        style={{ touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStrum}
        onPointerCancel={endStrum}
        role="group"
        aria-label="Kalimba — a thumb piano. Pluck a tongue to sound its note."
      >
        <defs>
          <linearGradient id="kal-wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a3a22" />
            <stop offset="0.5" stopColor="#7a4e2c" />
            <stop offset="1" stopColor="#4a2f1b" />
          </linearGradient>
          <radialGradient id="kal-hole" cx="0.5" cy="0.4" r="0.7">
            <stop offset="0" stopColor="#1b1109" />
            <stop offset="1" stopColor="#3a2415" />
          </radialGradient>
          <linearGradient id="kal-bridge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e9edf2" />
            <stop offset="0.45" stopColor="#aeb6bf" />
            <stop offset="0.55" stopColor="#8b939c" />
            <stop offset="1" stopColor="#cdd3da" />
          </linearGradient>
          <linearGradient id="kal-tine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8d949c" />
            <stop offset="0.28" stopColor="#f2f5f8" />
            <stop offset="0.5" stopColor="#c7ccd2" />
            <stop offset="0.72" stopColor="#eef1f4" />
            <stop offset="1" stopColor="#7e858d" />
          </linearGradient>
        </defs>

        {/* Board */}
        <rect x={PAD - 14} y={10} width={VB_W - (PAD - 14) * 2} height={VB_H - 24} rx={26} fill="url(#kal-wood)" />
        <rect
          x={PAD - 14}
          y={10}
          width={VB_W - (PAD - 14) * 2}
          height={VB_H - 24}
          rx={26}
          fill="none"
          stroke="rgba(0,0,0,0.3)"
          strokeWidth={2}
        />
        {/* Sound hole */}
        <circle cx={VB_W / 2} cy={296} r={30} fill="url(#kal-hole)" />
        <circle cx={VB_W / 2} cy={296} r={30} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={2} />

        {/* Hit targets — transparent, one per column, full height; they carry the
            focus and the pointer so a strum resolves cleanly and the keyboard
            reaches every tongue. Drawn first so the metal paints on top. */}
        {tines.map((t) => (
          <rect
            key={`hit-${t.col}`}
            ref={(el) => {
              hitRefs.current[t.col] = el
            }}
            data-kalimba-col={t.col}
            x={PAD + t.col * t.slotW}
            y={BRIDGE_Y - 8}
            width={t.slotW}
            height={t.len + 24}
            fill="transparent"
            tabIndex={t.col === focusCol ? 0 : -1}
            role="button"
            aria-label={`${t.name}, tongue ${t.col + 1} of ${N}`}
            style={{ cursor: 'pointer', outline: 'none' }}
            onFocus={() => {
              setFocusCol(t.col)
              setKbFocused(true)
            }}
            onBlur={() => setKbFocused(false)}
            onKeyDown={(e) => onKeyDown(e, t.col)}
          />
        ))}

        {/* Tines */}
        {tines.map((t) => {
          const tipY = BRIDGE_Y + t.len
          const focused = kbFocused && t.col === focusCol
          return (
            <g
              key={`tine-${t.col}`}
              ref={(el) => {
                tineRefs.current[t.col] = el
              }}
              style={{ transformOrigin: `${t.cx}px ${BRIDGE_Y}px`, transformBox: 'view-box', pointerEvents: 'none' }}
            >
              {/* shadow */}
              <rect x={t.x + 2.5} y={BRIDGE_Y + 3} width={TINE_W} height={t.len} rx={TINE_W / 2} fill="rgba(0,0,0,0.28)" />
              {/* steel tongue */}
              <rect x={t.x} y={BRIDGE_Y} width={TINE_W} height={t.len} rx={TINE_W / 2} fill="url(#kal-tine)" />
              {/* a thin centre highlight down the bar */}
              <rect x={t.cx - 1.5} y={BRIDGE_Y + 6} width={3} height={t.len - 16} rx={1.5} fill="rgba(255,255,255,0.45)" />
              {/* focus ring */}
              {focused && (
                <rect
                  x={t.x - 3}
                  y={BRIDGE_Y - 3}
                  width={TINE_W + 6}
                  height={t.len + 6}
                  rx={TINE_W / 2 + 3}
                  fill="none"
                  stroke="#DCF87C"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  opacity={0.8}
                />
              )}
              {/* lime pluck glow, flared by the animation */}
              <rect
                ref={(el) => {
                  glowRefs.current[t.col] = el
                }}
                x={t.x - 2}
                y={BRIDGE_Y - 2}
                width={TINE_W + 4}
                height={t.len + 4}
                rx={TINE_W / 2 + 2}
                fill="#DCF87C"
                opacity={0}
                style={{ mixBlendMode: 'screen' }}
              />
              {/* note letter near the free tip */}
              <text
                x={t.cx}
                y={tipY - 16}
                textAnchor="middle"
                fontSize={13}
                fontWeight={700}
                fill="#2a1a0f"
                style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}
              >
                {t.letter}
              </text>
              {/* tiny octave dot(s) above the letter for the upper octave */}
              {t.octave >= 5 && <circle cx={t.cx} cy={tipY - 32} r={1.8} fill="#2a1a0f" />}
            </g>
          )
        })}

        {/* Bridge bar clamping every tongue — drawn over the clamp ends */}
        <rect x={PAD - 6} y={BRIDGE_Y - 20} width={VB_W - (PAD - 6) * 2} height={26} rx={9} fill="url(#kal-bridge)" />
        <rect x={PAD - 6} y={BRIDGE_Y - 20} width={VB_W - (PAD - 6) * 2} height={5} rx={2.5} fill="rgba(255,255,255,0.5)" />
        {/* pressure bar */}
        <rect x={PAD - 2} y={BRIDGE_Y - 4} width={VB_W - (PAD - 2) * 2} height={5} rx={2.5} fill="rgba(60,66,72,0.85)" />
      </svg>

      {/* Controls */}
      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          aria-pressed={soundOn}
          className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
            soundOn
              ? 'border-[#DCF87C]/40 bg-[#DCF87C]/15 text-[#DCF87C]'
              : 'border-white/15 bg-white/5 text-white/50 hover:text-white/80'
          }`}
        >
          Sound {soundOn ? 'on' : 'off'}
        </button>
        <span className="text-sm tabular-nums text-white/40" aria-hidden="true">
          {last ? `last: ${last}` : 'pluck a tongue'}
        </span>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {last ? `Plucked ${last}` : ''}
      </p>
    </div>
  )
}

export default Kalimba
