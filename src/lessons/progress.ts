const KEY = 'daddybacus'
type Store = Pick<Storage, 'getItem' | 'setItem'>

/** Stars and settings, kept in the browser. Works in memory when storage is not allowed. */
export class Progress {
  private readonly best = new Map<string, number>()
  private isMuted = false

  constructor(private readonly store: Store | undefined) {
    try {
      const data = JSON.parse(store?.getItem(KEY) ?? '{}') as { stars?: Record<string, unknown>; muted?: unknown }
      this.isMuted = data.muted === true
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

  get muted(): boolean { return this.isMuted }
  set muted(value: boolean) {
    this.isMuted = value
    this.save()
  }

  private save(): void {
    try {
      this.store?.setItem(KEY, JSON.stringify({ stars: Object.fromEntries(this.best), muted: this.isMuted }))
    } catch { /* storage is full or blocked: keep going in memory */ }
  }
}
