import '#/bemComponents' // registers the bem.Modal__* components

import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import chai from 'chai'
import React from 'react'
import Modal from './modal'

function renderModal(props: Partial<React.ComponentProps<typeof Modal>> = {}) {
  return render(
    <MantineProvider>
      <Modal open onClose={props.onClose ?? (() => undefined)} title='Edit thing' {...props}>
        <Modal.Body>
          <button type='button'>Inside</button>
        </Modal.Body>
      </Modal>
    </MantineProvider>,
  )
}

describe('Modal accessible dialog', () => {
  it('is a modal dialog labelled by its title', () => {
    renderModal()
    const dialog = screen.getByRole('dialog', { name: 'Edit thing' })
    chai.expect(dialog.getAttribute('aria-modal')).to.equal('true')
  })

  it('labels the dialog with aria-label when a custom header replaces the title', () => {
    renderModal({ customModalHeader: <span>Custom</span> })
    chai.expect(screen.getByRole('dialog', { name: 'Edit thing' }).hasAttribute('aria-labelledby')).to.equal(false)
  })

  it('moves focus inside on open and refocuses the opener on unmount', async () => {
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()
    const { unmount } = renderModal()
    await waitFor(() => chai.expect(screen.getByRole('dialog').contains(document.activeElement)).to.equal(true))
    unmount()
    chai.expect(document.activeElement).to.equal(opener)
    opener.remove()
  })

  it('names the close button and calls onClose on click', () => {
    const onClose = jest.fn()
    renderModal({ onClose })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    chai.expect(onClose.mock.calls.length).to.equal(1)
  })

  it('keeps the close control as an anchor with the modal__x class', () => {
    renderModal()
    const close = screen.getByRole('button', { name: 'Close' })
    chai.expect(close.tagName).to.equal('A')
    chai.expect(close.classList.contains('modal__x')).to.equal(true)
  })

  it('closes on keyup, once each for Enter and Space, not on keydown', () => {
    const onClose = jest.fn()
    renderModal({ onClose })
    const close = screen.getByRole('button', { name: 'Close' })
    chai.expect(fireEvent.keyDown(close, { key: 'Enter' })).to.equal(false)
    chai.expect(fireEvent.keyDown(close, { key: ' ' })).to.equal(false)
    chai.expect(onClose.mock.calls.length).to.equal(0)
    fireEvent.keyUp(close, { key: ' ' })
    chai.expect(onClose.mock.calls.length).to.equal(1)
    fireEvent.keyDown(close, { key: 'Enter' })
    fireEvent.keyUp(close, { key: 'Enter' })
    chai.expect(onClose.mock.calls.length).to.equal(2)
    chai.expect(fireEvent.keyDown(close, { key: 'a' })).to.equal(true)
  })

  it('keeps Enter and Space on the close control from reaching window handlers', () => {
    renderModal({ onClose: jest.fn() })
    const seen: string[] = []
    const onWindowKeyDown = (evt: KeyboardEvent) => seen.push(evt.key)
    window.addEventListener('keydown', onWindowKeyDown)
    const close = screen.getByRole('button', { name: 'Close' })
    fireEvent.keyDown(close, { key: 'Enter' })
    fireEvent.keyDown(close, { key: ' ' })
    fireEvent.keyDown(close, { key: 'a' })
    window.removeEventListener('keydown', onWindowKeyDown)
    chai.expect(seen).to.deep.equal(['a'])
  })

  it('ignores a keyup that did not start on the close control', () => {
    const onClose = jest.fn()
    renderModal({ onClose })
    fireEvent.keyUp(screen.getByRole('button', { name: 'Close' }), { key: 'Enter' })
    chai.expect(onClose.mock.calls.length).to.equal(0)
  })

  it('closes once on Escape from inside the modal', () => {
    const onClose = jest.fn()
    renderModal({ onClose })
    fireEvent.keyDown(screen.getByRole('button', { name: 'Inside' }), { key: 'Escape' })
    chai.expect(onClose.mock.calls.length).to.equal(1)
  })

  it('ignores Escape aimed at something on top of the modal', () => {
    const onClose = jest.fn()
    renderModal({ onClose })
    const onTop = document.createElement('button')
    document.body.appendChild(onTop)
    fireEvent.keyDown(onTop, { key: 'Escape' })
    onTop.remove()
    chai.expect(onClose.mock.calls.length).to.equal(0)
  })

  it('closes on Escape that a control inside already handled', () => {
    // react-select prevents the default of every Escape, even with its menu closed.
    const onClose = jest.fn()
    renderModal({ onClose })
    const evt = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true })
    evt.preventDefault()
    screen.getByRole('button', { name: 'Close' }).dispatchEvent(evt)
    chai.expect(onClose.mock.calls.length).to.equal(1)
  })

  it('points aria-labelledby at an existing title element when `small` is set', () => {
    renderModal({ small: 'subtitle' as unknown as boolean })
    const dialog = screen.getByRole('dialog', { name: 'Edit thing' })
    chai.expect(document.getElementById(dialog.getAttribute('aria-labelledby') as string)).to.not.equal(null)
  })
})
