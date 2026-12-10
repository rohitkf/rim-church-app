import { plusDays } from './pastorDiary'

/**
 * Where things sit on the diary's week grid (0362, components/DiaryWeekGrid):
 * a block's height and top from its times, and lanes side by side where
 * blocks overlap. Free time is drawn behind the rest, at full width.
 */

/** Half an hour, in pixels: a finger's height, so a tap lands on the half hour meant. */
export const SLOT_PX = 24

/** 'asked' and 'taken' are somebody else's (0382): time they are waiting on, and time they were given. Never whose. */
export type BlockTone = 'appointment' | 'unavailable' | 'available' | 'waiting' | 'booked' | 'free' | 'asked' | 'taken'

export interface GridBlock {
  key: string
  start: Date
  end: Date
  tone: BlockTone
  title: string
  /** A second line, where there is room: a place, who asked. */
  sub?: string
  /** Pressing it opens it. Without, it is drawn under the grid's own presses. */
  onOpen?: () => void
}

export interface GridAllDay {
  key: string
  /** The local day it is on. */
  day: string
  title: string
  tone: BlockTone | 'church'
  onOpen?: () => void
}

/** Free time is what the rest sits on: drawn behind, the whole width of the day, never squeezing anything beside it. */
export const isGround = (b: GridBlock) => b.tone === 'available' || b.tone === 'free'

export interface Placed {
  block: GridBlock
  top: number
  height: number
  lane: number
  lanes: number
  /**
   * For free time only: how much of it, from its top, has nothing drawn
   * over it. Its words go there. A request for time sits IN free time,
   * which is the usual case and not the odd one, and it used to be drawn
   * straight over the free time's own wording.
   */
  clear?: number
}

/** One day's blocks, side by side where they overlap; free time behind them all, at full width. */
export function placeOnDay(blocks: GridBlock[], day: Date): Placed[] {
  const from = day.getTime()
  const to = plusDays(day, 1).getTime()
  const ground = blocks
    .filter((b) => isGround(b) && b.start.getTime() < to && b.end.getTime() > from)
    .map((block) => {
      const s = Math.max(block.start.getTime(), from)
      const e = Math.min(block.end.getTime(), to)
      return { block, top: ((s - from) / 1_800_000) * SLOT_PX, height: Math.max(((e - s) / 1_800_000) * SLOT_PX, 18), lane: 0, lanes: 1 } as Placed
    })
  const mine = blocks
    .filter((b) => !isGround(b) && b.start.getTime() < to && b.end.getTime() > from)
    .sort((a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime())
  const out: Placed[] = []
  let cluster: Placed[] = []
  let lanesEnd: number[] = []
  let clusterEnd = -Infinity
  const flush = () => {
    for (const p of cluster) p.lanes = Math.max(1, lanesEnd.length)
    cluster = []
    lanesEnd = []
  }
  for (const block of mine) {
    const s = Math.max(block.start.getTime(), from)
    const e = Math.min(block.end.getTime(), to)
    if (cluster.length && s >= clusterEnd) flush()
    let lane = lanesEnd.findIndex((end) => end <= s)
    if (lane < 0) {
      lane = lanesEnd.length
      lanesEnd.push(e)
    } else lanesEnd[lane] = e
    const minutes = (t: number) => (t - from) / 60_000
    const p: Placed = { block, top: (minutes(s) / 30) * SLOT_PX, height: Math.max(((e - s) / 1_800_000) * SLOT_PX, 18), lane, lanes: 1 }
    cluster.push(p)
    out.push(p)
    clusterEnd = Math.max(clusterEnd, e)
  }
  flush()
  for (const g of ground) {
    const over = out.filter((p) => p.top < g.top + g.height && p.top + p.height > g.top)
    g.clear = over.length ? Math.max(0, Math.min(...over.map((p) => p.top)) - g.top) : g.height
  }
  return [...ground, ...out]
}

