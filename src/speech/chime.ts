let context: AudioContext | undefined

/** A light bell: one note for a right move, three rising ones for a right answer. */
export function chime(kind: 'step' | 'right'): void {
  if (typeof AudioContext !== 'function') return
  context ??= new AudioContext()
  if (context.state !== 'running') void context.resume()
  for (const [i, pitch] of (kind === 'step' ? [784] : [523, 659, 784]).entries()) {
    const at = context.currentTime + i * 0.09
    const tone = context.createOscillator()
    const volume = context.createGain()
    tone.type = 'triangle'
    tone.frequency.value = pitch
    volume.gain.setValueAtTime(0, at)
    volume.gain.linearRampToValueAtTime(0.12, at + 0.01)
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.35)
    tone.connect(volume).connect(context.destination)
    tone.start(at)
    tone.stop(at + 0.4)
  }
}
