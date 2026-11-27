/**
 * NOTE: this is depracated, please try not to use it
 */

import React from 'react'

import autoBind from 'react-autobind'
import bem from '#/bem'

interface PopoverMenuProps {
  /** A callback run whenever popover is opened (made visible). */
  popoverSetVisible?: () => void
  /**
   * This is some weird mechanism for closing the popover from outside. You have
   * to pass a `true` value here, and the code observes property changes, and
   * would close popover :ironically_impressed_nod:.
   */
  clearPopover?: boolean
  blurEventDisabled?: boolean
  type?: string
  additionalModifiers?: string[]
  /** the element that will be opening the menu, menu will be placed in relation to it */
  triggerLabel: React.ReactNode
  /**
   * Accessible name for the toggle. Pass it when `triggerLabel` is an icon
   * only. It also exposes the toggle as a select-only combobox: Enter/Space/ArrowDown
   * open it, arrows move through the children marked `role='option'` (focus
   * stays on the toggle, `aria-activedescendant` points at the active item),
   * Enter/Space click the active item, Escape closes.
   */
  triggerAriaLabel?: string
  /** content of the menu, can be anything really */
  children?: React.ReactNode
}

interface PopoverMenuState {
  popoverVisible: boolean
  popoverHiding: boolean
  placement: string
  /** id of the keyboard-active menu item */
  activeId: string | null
}

const MENU_ITEMS = '[role=option]:not([aria-disabled=true])'
let nextMenuId = 0

type HTMLElementEvent<T extends HTMLElement> = Event & {
  target: T
  relatedTarget: T
}

export default class PopoverMenu extends React.Component<PopoverMenuProps, PopoverMenuState> {
  _mounted: boolean
  menuId = `popover-menu-${nextMenuId++}`
  /** Content element, taken from the toggle's keydown event (bem components do not forward refs). */
  menuEl: Element | null = null

  constructor(props: PopoverMenuProps) {
    super(props)
    this.state = {
      popoverVisible: false,
      popoverHiding: false,
      placement: 'below',
      activeId: null,
    }
    this._mounted = false
    autoBind(this)
  }

  componentDidMount() {
    this._mounted = true
  }

  componentWillUnmount() {
    this._mounted = false
  }
  // BUG: we should use `getDerivedStateFromProps` instead of depracated
  // `componentWillReceiveProps` but due to unnecessarily complex way of
  // operation of PopoverMenu, using this will cause some instances to open
  // only once.
  // static getDerivedStateFromProps(props, state) {
  //   if (state.popoverVisible && props.clearPopover) {
  //     return {popoverVisible: false};
  //   }
  //   return null;
  // }
  componentWillReceiveProps(nextProps: PopoverMenuProps) {
    if (this.state.popoverVisible && nextProps.clearPopover) {
      this.setState({
        popoverVisible: false,
      })
    }
  }

  toggle(evt: HTMLElementEvent<HTMLButtonElement>): boolean | void {
    const isBlur = evt.type === 'blur'

    if (isBlur && this.props.blurEventDisabled) {
      return false
    }

    if (isBlur && evt.relatedTarget && evt.relatedTarget.dataset && evt.relatedTarget.dataset.popoverMenuStopBlur) {
      // bring back focus to trigger to still enable this toggle callback
      // but don't close the menu
      evt.target.focus()
      return false
    }

    if (this.state.popoverVisible || isBlur) {
      this.setState({
        popoverHiding: true,
      })
      // if we setState and immediately hide popover then links will not register as clicked
      window.setTimeout(() => {
        if (!this._mounted) {
          return false
        }

        this.setState({
          popoverVisible: false,
          popoverHiding: false,
        })
        this.setActive(null)
        return true
      }, 200)
    } else {
      this.setState({
        popoverVisible: true,
      })
      this.setActive(null)
    }

    if (typeof this.props.popoverSetVisible === 'function' && !this.state.popoverVisible) {
      this.props.popoverSetVisible()
    }
  }

  getItems(): HTMLElement[] {
    return Array.from(this.menuEl?.querySelectorAll<HTMLElement>(MENU_ITEMS) ?? [])
  }

  setActive(item: HTMLElement | null) {
    this.menuEl?.querySelectorAll('[aria-selected]').forEach((el) => el.removeAttribute('aria-selected'))
    item?.setAttribute('aria-selected', 'true')
    item?.scrollIntoView?.({ block: 'nearest' })
    this.setState({ activeId: item?.id || null })
  }

  onToggleKeyDown(evt: React.KeyboardEvent<HTMLElement>) {
    const nativeEvt = evt.nativeEvent as unknown as HTMLElementEvent<HTMLButtonElement>
    this.menuEl = evt.currentTarget.nextElementSibling
    const items = this.getItems()
    const active = items.find((item) => item.id === this.state.activeId)
    const isOpen = this.state.popoverVisible
    const step = evt.key === 'ArrowDown' ? 1 : evt.key === 'ArrowUp' ? -1 : 0

    if (evt.key === 'Enter' || evt.key === ' ') {
      evt.preventDefault()
      if (isOpen && active) {
        active.click()
      }
      this.toggle(nativeEvt)
    } else if (step && !isOpen) {
      evt.preventDefault()
      this.toggle(nativeEvt)
      this.setActive(step > 0 ? items[0] : null)
    } else if (isOpen && step && items.length) {
      evt.preventDefault()
      const from = active ? items.indexOf(active) : step > 0 ? -1 : 0
      this.setActive(items[(from + step + items.length) % items.length])
    } else if (isOpen && (evt.key === 'Home' || evt.key === 'End') && items.length) {
      evt.preventDefault()
      this.setActive(evt.key === 'Home' ? items[0] : items[items.length - 1])
    } else if (isOpen && evt.key === 'Escape') {
      // defaultPrevented keeps escapeToParent from also closing the whole editor
      evt.preventDefault()
      this.toggle(nativeEvt)
    }
  }

  render() {
    const wrapperMods = this.props.additionalModifiers || []
    wrapperMods.push(this.state.placement)
    if (this.props.type) {
      wrapperMods.push(this.props.type)
    }

    const menuMods = []
    if (this.state.popoverHiding) {
      menuMods.push('hiding')
    }
    if (this.state.popoverVisible) {
      menuMods.push('visible')
    } else {
      menuMods.push('hidden')
    }

    return (
      <bem.PopoverMenu m={wrapperMods}>
        <bem.PopoverMenu__toggle
          onClick={this.toggle}
          onBlur={this.toggle}
          tabIndex={0}
          {...(this.props.triggerAriaLabel && {
            role: 'combobox',
            'aria-label': this.props.triggerAriaLabel,
            'aria-expanded': this.state.popoverVisible,
            'aria-haspopup': 'listbox',
            ...(this.state.popoverVisible && {
              'aria-controls': this.menuId,
              ...(this.state.activeId && { 'aria-activedescendant': this.state.activeId }),
            }),
            onKeyDown: this.onToggleKeyDown,
          })}
        >
          {this.props.triggerLabel}
        </bem.PopoverMenu__toggle>

        <bem.PopoverMenu__content
          m={menuMods}
          {...(this.props.triggerAriaLabel && {
            id: this.menuId,
            role: 'listbox',
            'aria-label': this.props.triggerAriaLabel,
          })}
        >
          {this.props.children}
        </bem.PopoverMenu__content>
      </bem.PopoverMenu>
    )
  }
}
