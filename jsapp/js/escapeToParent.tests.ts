import chai from 'chai'
import { initEscapeToParent, shouldFocusOnOpen } from '#/escapeToParent'

function press(init: KeyboardEventInit = {}, preventDefault = false) {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init })
  if (preventDefault) {
    event.preventDefault()
  }
  document.body.dispatchEvent(event)
}

describe('escapeToParent', () => {
  const postMessage = jest.fn()
  const fakeParent = { postMessage } as unknown as Window
  let cleanup: () => void
  let embedded: Window | null

  beforeEach(() => {
    postMessage.mockClear()
    embedded = fakeParent
    cleanup = initEscapeToParent(() => embedded)
  })

  afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
  })

  it('sends form_escape once on Escape when embedded and no dialog is open', () => {
    press()
    chai.expect(postMessage.mock.calls).to.deep.equal([['form_escape', '*']])
  })

  it('sends nothing when a dialog or menu is open or a question is being dragged', () => {
    for (const html of [
      '<div class="alertify"></div>',
      '<div class="modal" role="dialog" aria-modal="true"></div>',
      '<div role="dialog" aria-modal="true"></div>',
      '<div class="kobo-modal-overlay"></div>',
      '<div class="kobo-dropdown kobo-dropdown--menu-visible"></div>',
      '<li class="survey__row ui-sortable-helper"></li>',
    ]) {
      document.body.innerHTML = html
      press()
    }
    chai.expect(postMessage.mock.calls.length).to.equal(0)
  })

  it('ignores a hidden alertify dialog', () => {
    document.body.innerHTML =
      '<div class="alertify ajs-hidden"><div class="ajs-dialog" role="dialog" aria-modal="true"></div></div>'
    press()
    chai.expect(postMessage.mock.calls.length).to.equal(1)
  })

  it('sends nothing on a repeated key, a handled key, another key, or when not embedded', () => {
    press({ repeat: true })
    press({}, true)
    press({ key: 'Enter' })
    embedded = window
    press()
    chai.expect(postMessage.mock.calls.length).to.equal(0)
  })
})

describe('shouldFocusOnOpen', () => {
  const other = {} as Window

  it('is true only when embedded and nothing has focus', () => {
    chai.expect(shouldFocusOnOpen(other)).to.equal(true)
    chai.expect(shouldFocusOnOpen(window)).to.equal(false)
    chai.expect(shouldFocusOnOpen(null)).to.equal(false)
  })

  it('is false when an element already has focus', () => {
    const button = document.body.appendChild(document.createElement('button'))
    button.focus()
    chai.expect(shouldFocusOnOpen(other)).to.equal(false)
    button.remove()
  })
})
