const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
const DATA = '/usr/share/espeak-ng-data'

/** Bulgarian text to wav, computed on this device. */
export async function synthesize(text: string): Promise<Uint8Array> {
  const { default: run, wasm, files } = await import('virtual:espeak')
  return new Promise((resolve, reject) => {
    let disk: Parameters<Parameters<typeof run>[0]['mount']>[0]
    run({
      arguments: ['-v', 'bg', '-s', '135', '-p', '58', '-w', 'speech.wav', text],
      wasmBinary: bytes(wasm),
      mount(fs) {
        disk = fs
        fs.createPath('/', `${DATA}/lang/zls`.slice(1), true, true)
        for (const [name, data] of Object.entries(files)) fs.writeFile(`${DATA}/${name}`, bytes(data))
      },
      postRun() {
        try { resolve(disk.readFile('speech.wav')) } catch (error) { reject(error) }
      },
      onAbort: reject,
      print: () => {},
      printErr: () => {},
    })
  })
}
