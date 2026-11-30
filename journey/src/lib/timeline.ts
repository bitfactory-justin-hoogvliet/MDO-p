import { toTime } from './format'

const MS_PER_MONTH = 30.4375 * 24 * 60 * 60 * 1000

export interface TimeScale {
  /** Total width in px from `from` to `to`. */
  width: number
  /** Horizontal position (px) of a date. */
  x: (iso: string) => number
  /** 1 January of every year inside the range, with its position. */
  years: { year: number; x: number }[]
}

/** Linear time → pixel scale for the horizontal timeline. */
export function createTimeScale(from: string, to: string, pxPerMonth: number): TimeScale {
  const start = toTime(from)
  const end = toTime(to)
  const pxPerMs = pxPerMonth / MS_PER_MONTH
  const toX = (time: number) => Math.round((time - start) * pxPerMs)

  const years: TimeScale['years'] = []
  for (let year = new Date(start).getUTCFullYear(); ; year++) {
    const time = Date.UTC(year, 0, 1)
    if (time > end) break
    if (time >= start) years.push({ year, x: toX(time) })
  }

  return { width: toX(end), x: (iso) => toX(toTime(iso)), years }
}

export interface Placed<T> {
  item: T
  x: number
  lane: number
}

/**
 * Stacks items in lanes so their labels (labelWidth px wide, starting at x) never overlap.
 * Greedy: each item goes into the first lane that is free at its x.
 */
export function placeInLanes<T>(
  items: T[],
  xOf: (item: T) => number,
  labelWidth: number,
): { placed: Placed<T>[]; laneCount: number } {
  const laneEnds: number[] = []
  const placed = [...items]
    .map((item) => ({ item, x: xOf(item) }))
    .sort((a, b) => a.x - b.x)
    .map(({ item, x }) => {
      let lane = laneEnds.findIndex((end) => end <= x)
      if (lane === -1) lane = laneEnds.length
      laneEnds[lane] = x + labelWidth
      return { item, x, lane }
    })
  return { placed, laneCount: Math.max(1, laneEnds.length) }
}

export const ZOOM_LEVELS = {
  overzicht: { label: 'Overzicht', pxPerMonth: 16 },
  normaal: { label: 'Normaal', pxPerMonth: 32 },
  detail: { label: 'Detail', pxPerMonth: 72 },
} as const
export type ZoomLevel = keyof typeof ZOOM_LEVELS
