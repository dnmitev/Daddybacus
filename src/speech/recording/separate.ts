import address from './voice.mp3?url'

/** For the site: the voice is a file of its own, downloaded once and kept. */
export async function loadRecording(): Promise<Uint8Array> {
  const response = await fetch(address)
  if (!response.ok) throw new Error(`voice: ${response.status}`)
  return new Uint8Array(await response.arrayBuffer())
}
