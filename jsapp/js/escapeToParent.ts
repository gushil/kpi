// Form Designer runs in a cross-origin iframe inside Study Designer, so an Escape
// keypress in here never reaches the parent page. Tell the parent with a plain message
// (same style as 'form_saveneeded'); the parent decides what to do.

/**
 * Something that handles Escape itself: a visible alertify dialog, any modal dialog such
 * as the generic `Modal` or a Mantine one, a `KoboModal` overlay, an open `KoboDropdown`
 * menu, or a question being dragged (Escape cancels the drag). These listen without
 * preventDefault, or later on window, so `defaultPrevented` cannot see them.
 * `.ajs-dialog` is left out of the modal rule: alertify keeps a closed dialog in the
 * page with its role, so only the `.alertify:not(.ajs-hidden)` rule decides for alertify.
 */
const OPEN_DIALOG_SELECTOR = [
  '.alertify:not(.ajs-hidden)',
  '[role="dialog"][aria-modal="true"]:not(.ajs-dialog)',
  '.kobo-modal-overlay',
  '.kobo-dropdown--menu-visible',
  '.ui-sortable-helper',
].join(', ')

/** True when Form Designer runs inside another page (the Study Designer iframe). */
export function isEmbedded(parent: Window | null = window.parent): boolean {
  return parent !== null && parent !== window
}

/** Keyboard users land in the form when it opens, unless something (e.g. a Userpilot step) already has focus. */
export function shouldFocusOnOpen(parent: Window | null = window.parent, doc: Document = document): boolean {
  return isEmbedded(parent) && (!doc.activeElement || doc.activeElement === doc.body)
}

export function shouldForwardEscape(event: KeyboardEvent, parent: Window | null = window.parent): boolean {
  return (
    event.key === 'Escape' &&
    !event.repeat &&
    !event.defaultPrevented &&
    isEmbedded(parent) &&
    !document.querySelector(OPEN_DIALOG_SELECTOR)
  )
}

/** Keydown on document, bubble phase. Returns a cleanup function. */
export function initEscapeToParent(getParent: () => Window | null = () => window.parent) {
  const onKeyDown = (event: KeyboardEvent) => {
    const parent = getParent()
    if (parent && shouldForwardEscape(event, parent)) {
      parent.postMessage('form_escape', '*')
    }
  }
  document.addEventListener('keydown', onKeyDown)
  return () => document.removeEventListener('keydown', onKeyDown)
}
