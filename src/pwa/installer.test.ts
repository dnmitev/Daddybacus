// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { Installer } from './installer'

const offer = (outcome = 'accepted') =>
  Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: vi.fn(async () => ({ outcome })) })

it('waits for the browser to offer installing, then asks only when told to', async () => {
  const installer = new Installer(window)
  const changed = vi.fn()
  installer.onChange = changed
  expect(installer.available).toBe(false)
  const event = offer()
  window.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  expect(installer.available).toBe(true)
  expect(event.prompt).not.toHaveBeenCalled()
  await installer.install()
  expect(event.prompt).toHaveBeenCalledTimes(1)
  expect(installer.available).toBe(false) // the browser allows each offer once
  expect(changed).toHaveBeenCalledTimes(2)
})
it('withdraws the offer once the app is installed another way', () => {
  const installer = new Installer(window)
  window.dispatchEvent(offer())
  window.dispatchEvent(new Event('appinstalled'))
  expect(installer.available).toBe(false)
})
