import alertify from 'alertifyjs'
import chai from 'chai'
import '#/alertifyA11y'

describe('alertifyA11y', () => {
  afterEach(() => {
    alertify.closeAll()
    document.body.innerHTML = ''
  })

  it('gives a confirm role, label and description', () => {
    const dialog = alertify.confirm(
      'Delete?',
      'This cannot be undone.',
      () => undefined,
      () => undefined,
    )
    const el = dialog.elements.dialog
    chai.expect(el.getAttribute('role')).to.equal('alertdialog')
    chai.expect(el.getAttribute('aria-modal')).to.equal('true')
    const title = document.getElementById(el.getAttribute('aria-labelledby') as string)
    chai.expect(title?.textContent).to.equal('Delete?')
    chai
      .expect(document.getElementById(el.getAttribute('aria-describedby') as string)?.textContent)
      .to.contain('cannot be undone')
  })

  it('leaves focus to alertify, so a prompt keeps its input focused', () => {
    const dialog = alertify.prompt(
      'Name?',
      'x',
      '',
      () => undefined,
      () => undefined,
    )
    chai.expect(dialog.__internal.focus.element).to.be.instanceOf(HTMLInputElement)
  })

  it('still applies when the caller sets its own onshow', () => {
    // `alert` is a singleton no other test shows, so show() runs on a fresh instance
    const onshow = jest.fn()
    const dialog = alertify.alert().set({ onshow, title: 'Own onshow', message: 'x' }).show()
    chai.expect(onshow.mock.calls.length).to.equal(1)
    chai.expect(dialog.elements.dialog.getAttribute('role')).to.equal('alertdialog')
  })

  it('names the close and focus-wrap buttons and labels the prompt input', () => {
    const dialog = alertify.prompt(
      'Name?',
      'x',
      '',
      () => undefined,
      () => undefined,
    )
    const { commands, reset, content } = dialog.elements
    chai.expect(commands.close.getAttribute('aria-label')).to.equal('Close')
    chai.expect(reset[0].getAttribute('aria-label')).to.equal('Dialog start')
    chai.expect(reset[1].getAttribute('aria-label')).to.equal('Dialog end')
    const label = document.getElementById(
      dialog.elements.dialog.querySelector('.ajs-input')?.getAttribute('aria-labelledby') as string,
    )
    chai.expect(label?.textContent).to.equal('x')
    chai.expect(label?.contains(dialog.elements.dialog.querySelector('.ajs-input'))).to.equal(false)
    chai.expect(content.contains(label)).to.equal(true)
    chai.expect(dialog.elements.dialog.getAttribute('aria-describedby')).to.equal(label?.id)
  })

  it('refocuses a connected opener when focus is lost on close, once per show', () => {
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()
    const dialog = alertify.confirm(
      'Delete?',
      'x',
      () => undefined,
      () => undefined,
    )
    const spy = jest.spyOn(opener, 'focus')
    ;(document.activeElement as HTMLElement).blur()
    dialog.hooks.onclose?.()
    chai.expect(spy.mock.calls.length).to.equal(1)
    chai.expect(document.activeElement).to.equal(opener)
    opener.blur()
    dialog.hooks.onclose?.()
    chai.expect(spy.mock.calls.length).to.equal(1)
  })

  it('does not refocus a removed opener', () => {
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()
    const dialog = alertify.confirm(
      'Delete?',
      'x',
      () => undefined,
      () => undefined,
    )
    const spy = jest.spyOn(opener, 'focus')
    opener.remove()
    dialog.hooks.onclose?.()
    chai.expect(spy.mock.calls.length).to.equal(0)
  })
})
