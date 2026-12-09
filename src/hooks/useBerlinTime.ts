import { useEffect, useState } from 'react'

export interface BerlinTime {
  /** Live HH:MM:SS string in Europe/Berlin, 24-hour. */
  time: string
  /** Current Berlin hour (0-23). */
  hour: number
  /** Soft sense of whether a reply is likely soon — never a hard promise. */
  awake: boolean
  /** Short uppercase weekday in Berlin, e.g. "MON". */
  weekday: string
  /** Short uppercase day + month in Berlin, e.g. "09 DEC". */
  dateLabel: string
  /** How far through the Berlin day we are, 0..1 (local seconds since midnight
   * ÷ 86400). Ticks every second, so a meter built on it reads as live. */
  dayFraction: number
}

// Live local time in Berlin, so surfaces that show it feel present rather than
// static. Shared by the Contact page and the About snapshot so they never drift.
export function useBerlinTime(): BerlinTime {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Berlin',
    hour12: false,
  }).format(now)

  // Hours, minutes and seconds read back as numbers from the same Berlin wall
  // clock, so the derived date and day-fraction never disagree with `time`.
  const [hh, mm, ss] = time.split(':').map(Number)
  const hour = hh

  const awake = hour >= 8 && hour < 24

  const weekday = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    timeZone: 'Europe/Berlin',
  })
    .format(now)
    .toUpperCase()

  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Europe/Berlin',
  })
    .format(now)
    .toUpperCase()

  const dayFraction = (hh * 3600 + mm * 60 + ss) / 86400

  return { time, hour, awake, weekday, dateLabel, dayFraction }
}
