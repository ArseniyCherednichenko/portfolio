import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/**
 * LiteBrite — the backlit peg toy, rebuilt as a board you compose on.
 *
 * It belongs to the Objects & toys family but is the odd one of the drawing
 * cluster: the Etch A Sketch gives you one unbroken line from two knobs and the
 * Zen garden gives you grooves you rake into sand — both are a single tool
 * dragged across a surface. This hands you a tray of coloured pegs and a black
 * board drilled with holes, and the picture is whatever light you push into it,
 * peg by peg. So it is the one toy here that is additive and in colour: you pick
 * a bulb from the tray and place it, and the board glows wherever you have been.
 *
 * How it is drawn: pure DOM and CSS, no canvas. The board is a CSS grid of
 * `cols × rows` square cells; an empty cell is a drilled dark hole and a lit one
 * is a translucent bulb with a radial core and a soft bloom, its colour carried
 * on a per-peg `--peg` custom property (styles live in index.css). Nothing is
 * measured — a cell's whole identity is one integer in the `pegs` array (−1 for
 * empty, otherwise a palette index), so a repaint is a single number changing.
 *
 * Interaction. Pointer: press a hole to light it with the chosen colour (press a
 * lit peg of that same colour to pull it back out), and drag to lay a run — the
 * board decides paint-or-erase from the first cell and holds that mode for the
 * whole stroke, resolving the cell under the pointer each move via
 * `elementFromPoint`, so a drag works the same under a mouse or a finger.
 * Keyboard: the grid is a roving-tabindex field — arrows walk the focus, Home/
 * End jump to the row ends, Enter/Space toggles the focused hole, Delete clears
 * it, and the number keys 1–8 pick a bulb. Every hole is a real labelled button
 * that reads its position and colour, the tray is a radiogroup, and a live
 * region announces the chosen colour and the running count of lit pegs.
 *
 * It opens already lit — a seeded diamond framing a single centre bulb — so the
 * board is never a blank grid of holes you have to guess at. Reset relights that
 * figure; Clear pulls every peg. Under reduced motion the place-in scale and the
 * idle twinkle both drop (the global guard neutralises the keyframes), so pegs
 * simply appear already lit and hold still — fully usable, just without the life.
 */

export interface LiteBriteColor {
  /** Short name, used in labels and the live region. */
  name: string
  /** Core colour of the bulb. */
  hex: string
}

/** Eight bulbs — the site's lime leads, then a spread cool-to-warm, closing on
 * a plain white. Tuned to glow cleanly on the near-black board. */
export const LITEBRITE_COLORS: readonly LiteBriteColor[] = [
  { name: 'Lime', hex: '#DCF87C' },
  { name: 'Teal', hex: '#5EEAD4' },
  { name: 'Sky', hex: '#7DD3FC' },
  { name: 'Violet', hex: '#C4B5FD' },
  { name: 'Pink', hex: '#F9A8D4' },
  { name: 'Amber', hex: '#FCD34D' },
  { name: 'Orange', hex: '#FB923C' },
  { name: 'White', hex: '#F4F7FB' },
]

interface LiteBriteProps {
  className?: string
  cols?: number
  rows?: number
}

/** Build the opening figure: a diamond outline (Manhattan ring) around the
 * board centre in lime, with a single white bulb pinned dead centre. Pure
 * geometry — no randomness — so the board opens the same way every load. */
function seedBoard(cols: number, rows: number): Int8Array {
  const board = new Int8Array(cols * rows).fill(-1)
  const cx = (cols - 1) / 2
  const cy = (rows - 1) / 2
  const r = Math.max(2, Math.min(Math.floor((rows - 1) / 2), 6))
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const d = Math.abs(col - cx) + Math.abs(row - cy)
      // Allow the half-step centre (even/odd board) to still ring cleanly.
      if (Math.abs(d - r) < 0.5) board[row * cols + col] = 0 // lime ring
    }
  }
  const centre = Math.round(cy) * cols + Math.round(cx)
  board[centre] = 7 // white core bulb
  return board
}

export function LiteBrite({ className = '', cols = 19, rows = 13 }: LiteBriteProps) {
  const [pegs, setPegs] = useState<Int8Array>(() => seedBoard(cols, rows))
  const [active, setActive] = useState(0)
  const [focusIndex, setFocusIndex] = useState<number>(() => Math.round((rows - 1) / 2) * cols + Math.round((cols - 1) / 2))

  const boardRef = useRef<HTMLDivElement>(null)
  const cellRefs = useRef<Array<HTMLButtonElement | null>>([])
  // Drag state: are we laying bulbs or pulling them, for the whole stroke.
  const strokeRef = useRef<'paint' | 'erase' | null>(null)
  const activeRef = useRef(active)
  activeRef.current = active

  const total = cols * rows
  const litCount = useMemo(() => {
    let n = 0
    for (let i = 0; i < pegs.length; i++) if (pegs[i] >= 0) n++
    return n
  }, [pegs])

  const setCell = useCallback((index: number, value: number) => {
    setPegs((prev) => {
      if (prev[index] === value) return prev
      const next = Int8Array.from(prev)
      next[index] = value
      return next
    })
  }, [])

  /** Toggle a single cell against the active colour (place it, or pull it if it
   * already holds that colour). Returns the resolved mode so a drag can lock to
   * it. */
  const toggleCell = useCallback(
    (index: number): 'paint' | 'erase' => {
      const current = pegs[index]
      if (current === activeRef.current) {
        setCell(index, -1)
        return 'erase'
      }
      setCell(index, activeRef.current)
      return 'paint'
    },
    [pegs, setCell],
  )

  // ——— Pointer drag: resolve the cell under the pointer each move ———
  const cellFromPoint = (clientX: number, clientY: number): number | null => {
    const el = document.elementFromPoint(clientX, clientY)
    const cell = el?.closest<HTMLElement>('[data-cell]')
    if (!cell) return null
    const idx = Number(cell.dataset.cell)
    return Number.isInteger(idx) ? idx : null
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const idx = cellFromPoint(e.clientX, e.clientY)
    if (idx == null) return
    e.preventDefault()
    strokeRef.current = toggleCell(idx)
    setFocusIndex(idx)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!strokeRef.current) return
    const idx = cellFromPoint(e.clientX, e.clientY)
    if (idx == null) return
    e.preventDefault()
    setCell(idx, strokeRef.current === 'paint' ? activeRef.current : -1)
  }

  useEffect(() => {
    const end = () => {
      strokeRef.current = null
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [])

  // ——— Keyboard: roving focus + toggle + palette shortcuts ———
  const moveFocus = (index: number) => {
    setFocusIndex(index)
    cellRefs.current[index]?.focus()
  }

  const handleCellKeyDown = (e: React.KeyboardEvent, index: number) => {
    const row = Math.floor(index / cols)
    const col = index % cols
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault()
        if (col < cols - 1) moveFocus(index + 1)
        break
      case 'ArrowLeft':
        e.preventDefault()
        if (col > 0) moveFocus(index - 1)
        break
      case 'ArrowDown':
        e.preventDefault()
        if (row < rows - 1) moveFocus(index + cols)
        break
      case 'ArrowUp':
        e.preventDefault()
        if (row > 0) moveFocus(index - cols)
        break
      case 'Home':
        e.preventDefault()
        moveFocus(row * cols)
        break
      case 'End':
        e.preventDefault()
        moveFocus(row * cols + (cols - 1))
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        toggleCell(index)
        break
      case 'Delete':
      case 'Backspace':
        e.preventDefault()
        setCell(index, -1)
        break
      default:
        if (/^[1-8]$/.test(e.key)) {
          e.preventDefault()
          setActive(Number(e.key) - 1)
        }
    }
  }

  const activeColor = LITEBRITE_COLORS[active]

  return (
    <div className={className}>
      {/* Tray — the bulbs you can choose from. */}
      <div
        role="radiogroup"
        aria-label="Bulb colour"
        className="mx-auto flex max-w-fit flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-2"
      >
        {LITEBRITE_COLORS.map((c, i) => {
          const selected = i === active
          return (
            <button
              key={c.name}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${c.name}${selected ? ', selected' : ''} (key ${i + 1})`}
              onClick={() => setActive(i)}
              className={`relative grid h-7 w-7 place-items-center rounded-full outline-none transition focus-visible:ring-2 focus-visible:ring-white/70 ${
                selected ? 'scale-110' : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span
                aria-hidden
                className="block h-5 w-5 rounded-full"
                style={{
                  background: `radial-gradient(circle at 38% 34%, #fff6, ${c.hex})`,
                  boxShadow: selected
                    ? `0 0 0 2px rgba(255,255,255,0.85), 0 0 12px ${c.hex}`
                    : `0 0 0 1px rgba(255,255,255,0.15)`,
                }}
              />
            </button>
          )
        })}
      </div>

      {/* The board. */}
      <div
        ref={boardRef}
        role="group"
        aria-label={`Light board, ${cols} by ${rows} holes. ${litCount} pegs lit.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        className="lb-board mx-auto mt-6 grid w-full max-w-[34rem] touch-none select-none gap-[2px] rounded-2xl p-3 sm:p-4"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, i) => {
          const colorIndex = pegs[i]
          const lit = colorIndex >= 0
          const color = lit ? LITEBRITE_COLORS[colorIndex] : null
          const row = Math.floor(i / cols)
          const col = i % cols
          return (
            <button
              key={i}
              type="button"
              data-cell={i}
              ref={(el) => {
                cellRefs.current[i] = el
              }}
              tabIndex={i === focusIndex ? 0 : -1}
              onFocus={() => setFocusIndex(i)}
              onKeyDown={(e) => handleCellKeyDown(e, i)}
              aria-label={`Row ${row + 1}, column ${col + 1}: ${lit ? `lit ${color!.name}` : 'empty'}`}
              className="lb-cell"
            >
              <span
                aria-hidden
                className={lit ? 'lb-peg' : 'lb-hole'}
                style={lit ? ({ '--peg': color!.hex, '--tw': `${(i % 7) * 0.18}s` } as React.CSSProperties) : undefined}
              />
            </button>
          )
        })}
      </div>

      {/* Controls + honest readout. */}
      <div className="mx-auto mt-5 flex max-w-[34rem] flex-wrap items-center justify-center gap-3 text-sm">
        <span className="tabular-nums text-white/55">
          {litCount} {litCount === 1 ? 'peg' : 'pegs'} lit
        </span>
        <span className="text-white/20">/</span>
        <button
          type="button"
          onClick={() => setPegs(seedBoard(cols, rows))}
          className="rounded-full border border-white/15 px-3 py-1 text-white/80 transition hover:border-[#DCF87C]/60 hover:text-white"
        >
          Reset figure
        </button>
        <button
          type="button"
          onClick={() => setPegs(new Int8Array(total).fill(-1))}
          className="rounded-full border border-white/15 px-3 py-1 text-white/80 transition hover:border-[#DCF87C]/60 hover:text-white"
        >
          Clear board
        </button>
      </div>

      {/* Live region — colour choice and the running lit count for AT. */}
      <p aria-live="polite" className="sr-only">
        {activeColor.name} bulb selected. {litCount} pegs lit.
      </p>
    </div>
  )
}

export default LiteBrite
