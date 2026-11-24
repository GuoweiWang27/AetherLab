import { reactionCatalog, reactionCodes } from './reactionCatalog'
import type { ReactionId } from './reactionCatalog'

export const reactionHistoryLimit = 96
export const reactionHighlightTicks = 48

export interface ReactionEvent {
  sequence: number
  id: ReactionId
  tick: number
  x: number
  y: number
  temperature: number
  catalyzed: boolean
  stirred: boolean
}

export class ReactionActivity {
  private readonly marks: Uint32Array
  private readonly codes: Uint8Array
  private readonly history = new Array<ReactionEvent | undefined>(reactionHistoryLimit)
  total = 0
  newestTick = -Infinity

  constructor(private readonly width: number, length: number) {
    this.marks = new Uint32Array(length)
    this.codes = new Uint8Array(length)
  }

  record(id: ReactionId, tick: number, site: number, temperature: number, catalyzed = false, stirred = false) {
    const sequence = ++this.total
    this.history[(sequence - 1) % reactionHistoryLimit] = {
      sequence, id, tick, x: site % this.width, y: Math.floor(site / this.width), temperature, catalyzed, stirred,
    }
    this.marks[site] = tick + 1
    this.codes[site] = stirred ? reactionCodes.stirring : catalyzed ? reactionCodes.catalyst : reactionCodes[reactionCatalog[id].kind]
    this.newestTick = tick
  }

  recent(limit = reactionHistoryLimit): ReactionEvent[] {
    const events: ReactionEvent[] = []
    const length = Math.min(this.total, reactionHistoryLimit, limit)
    for (let offset = 0; offset < length; offset++) {
      const event = this.history[(this.total - 1 - offset) % reactionHistoryLimit]
      if (event) events.push(event)
    }
    return events
  }

  get markedTicks(): Readonly<Uint32Array> { return this.marks }
  get markedKinds(): Readonly<Uint8Array> { return this.codes }

  clear() {
    if (!this.total) return
    this.marks.fill(0)
    this.codes.fill(0)
    this.history.fill(undefined)
    this.total = 0
    this.newestTick = -Infinity
  }
}
