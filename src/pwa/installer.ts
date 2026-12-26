interface InstallOffer extends Event { prompt(): Promise<unknown> }

/** Holds the browser's offer to install the app until somebody presses our button. */
export class Installer {
  onChange: () => void = () => {}
  private offer: InstallOffer | undefined

  constructor(target: EventTarget) {
    target.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault()
      this.set(event as InstallOffer)
    })
    target.addEventListener('appinstalled', () => this.set(undefined))
  }

  get available(): boolean { return this.offer !== undefined }

  async install(): Promise<void> {
    const offer = this.offer
    if (!offer) return
    this.set(undefined)
    await offer.prompt()
  }

  private set(offer: InstallOffer | undefined): void {
    this.offer = offer
    this.onChange()
  }
}
