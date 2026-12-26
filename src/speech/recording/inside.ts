import recording from './voice.mp3?inline'

/** For the single file: the voice is inside the page. The build for the site uses separate.ts instead. */
export const loadRecording = async (): Promise<Uint8Array> =>
  Uint8Array.from(atob(recording.slice(recording.indexOf(',') + 1)), (c) => c.charCodeAt(0))
