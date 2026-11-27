import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import '#/bemComponents'
import { expect } from '@jest/globals'
import PopoverMenu from '#/popoverMenu'

const onClick = jest.fn()

function renderMenu(triggerAriaLabel?: string) {
  render(
    <PopoverMenu triggerLabel='trigger' triggerAriaLabel={triggerAriaLabel}>
      <a id='first' role='option' onClick={onClick.bind(null, 'one')}>
        One
      </a>
      <a id='second' role='option' onClick={onClick.bind(null, 'two')}>
        Two
      </a>
    </PopoverMenu>,
  )
  return screen.getByText('trigger')
}

describe('PopoverMenu keyboard', () => {
  beforeEach(() => onClick.mockClear())

  it('opens with ArrowDown, moves the active item with wrap-around, Enter clicks it with its argument', () => {
    const toggle = renderMenu('Manage')
    fireEvent.keyDown(toggle, { key: 'ArrowDown' })
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(toggle.getAttribute('aria-haspopup')).toBe('listbox')
    expect(toggle.getAttribute('aria-activedescendant')).toBe('first')
    expect(document.getElementById('first')?.getAttribute('aria-selected')).toBe('true')

    fireEvent.keyDown(toggle, { key: 'ArrowDown' })
    expect(toggle.getAttribute('aria-activedescendant')).toBe('second')
    fireEvent.keyDown(toggle, { key: 'ArrowDown' })
    expect(toggle.getAttribute('aria-activedescendant')).toBe('first')
    fireEvent.keyDown(toggle, { key: 'ArrowUp' })
    expect(toggle.getAttribute('aria-activedescendant')).toBe('second')

    fireEvent.keyDown(toggle, { key: 'Enter' })
    expect(onClick.mock.calls).toEqual([['two', expect.anything()]])
  })

  it('Escape closes and drops aria-activedescendant', async () => {
    const toggle = renderMenu('Manage')
    fireEvent.keyDown(toggle, { key: 'ArrowDown' })
    fireEvent.keyDown(toggle, { key: 'Escape' })
    expect(onClick).not.toHaveBeenCalled()
    // The menu hides on a 200 ms timer; wait for it instead of sleeping a fixed time.
    await waitFor(() => expect(toggle.getAttribute('aria-expanded')).toBe('false'))
    expect(toggle.hasAttribute('aria-activedescendant')).toBe(false)
    expect(document.querySelector('[aria-selected]')).toBeNull()
  })

  it('without triggerAriaLabel adds no menu attributes', () => {
    const toggle = renderMenu()
    fireEvent.keyDown(toggle, { key: 'ArrowDown' })
    for (const attr of ['role', 'aria-haspopup', 'aria-controls', 'aria-activedescendant']) {
      expect(toggle.hasAttribute(attr)).toBe(false)
    }
    expect(document.querySelector('.popover-menu__content')?.hasAttribute('role')).toBe(false)
    expect(document.querySelector('.popover-menu__content')?.hasAttribute('id')).toBe(false)
  })
})
