/// <reference types="vite/client" />
declare module 'virtual:espeak' {
  interface FileSystem {
    createPath(parent: string, path: string, canRead: boolean, canWrite: boolean): void
    writeFile(path: string, data: Uint8Array): void
    readFile(path: string): Uint8Array
  }
  interface Options {
    arguments: string[]
    wasmBinary: Uint8Array
    mount(fs: FileSystem): void
    postRun(): void
    onAbort(reason: unknown): void
    print(text: string): void
    printErr(text: string): void
  }
  export default function run(options: Options): void
  export const wasm: string
  export const files: Record<string, string>
}
