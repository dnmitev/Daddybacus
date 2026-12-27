const KEY = 'daddybacus'
export type Place = 'free' | 'lesson'
type Store = Pick<Storage, 'getItem' | 'setItem'>

/** Stars and settings, kept in the browser. Works in memory when storage is not allowed. */
export class Progress {
  private readonly best = new Map<string, number>()
  private isMuted = false
  /** In lessons the number is off at first, because it does the reading for the child. */
  private readonly number: Record<Place, boolean> = { free: true, lesson: false }

  private met = 0

  constructor(private readonly store: Store | undefined) {
    try {
      const data = JSON.parse(store?.getItem(KEY) ?? '{}') as { stars?: Record<string, unknown>; muted?: unknown; friends?: unknown; number?: Partial<Record<Place, unknown>> }
      this.isMuted = data.muted === true
      if (Number.isInteger(data.friends)) this.met = Math.max(0, data.friends as number)
      for (const place of ['free', 'lesson'] as const) {
        const saved = data.number?.[place]
        if (typeof saved === 'boolean') this.number[place] = saved
      }
      for (const [id, stars] of Object.entries(data.stars ?? {})) {
        if (stars === 1 || stars === 2 || stars === 3) this.best.set(id, stars)
      }
    } catch { /* start afresh */ }
  }

  stars(lesson: string): number { return this.best.get(lesson) ?? 0 }
  award(lesson: string, stars: number): void {
    this.best.set(lesson, Math.max(stars, this.stars(lesson)))
    this.save()
  }

  /** How many of Topcho's friends have come. */
  get friends(): number { return this.met }
  /** Lets the next friend in and tells which one, or undefined when all are here. */
  meetFriend(all: number): number | undefined {
    if (this.met >= all) return undefined
    this.met++
    this.save()
    return this.met - 1
  }

  get muted(): boolean { return this.isMuted }
  set muted(value: boolean) {
    this.isMuted = value
    this.save()
  }

  showsNumber(place: Place): boolean { return this.number[place] }
  setShowsNumber(place: Place, on: boolean): void {
    this.number[place] = on
    this.save()
  }

  private save(): void {
    try {
      this.store?.setItem(KEY, JSON.stringify({ stars: Object.fromEntries(this.best), muted: this.isMuted, number: this.number, friends: this.met }))
    } catch { /* storage is full or blocked: keep going in memory */ }
  }
}
