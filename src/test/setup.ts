import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { setMedia } from './media'

// jsdom implements neither matchMedia nor modal dialogs.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
HTMLDialogElement.prototype.close = function () {
  this.open = false
}

beforeEach(() => setMedia([]))

afterEach(() => {
  cleanup()
  localStorage.clear()
})
