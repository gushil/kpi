// Global accessibility defaults for every alertifyjs dialog.
// alertify has no role/aria support, so every dialog gets them from one hook.
import alertify from 'alertifyjs'

let nextId = 0
const openers = new WeakMap<AlertifyDialogInstance, Element>()

/** Runs on every show of every alertify dialog (the hook is internal, so per-dialog `onshow` settings are untouched). */
export function applyDialogA11y(instance: AlertifyDialogInstance) {
  const { dialog, header, content } = instance.elements
  const hasTitle = !!header.textContent?.trim()
  const hasButtons = instance.__internal.buttons.length > 0

  dialog.setAttribute('role', hasButtons ? 'alertdialog' : 'dialog')
  dialog.setAttribute('aria-modal', String(instance.isModal()))
  if (hasTitle) {
    header.id ||= `alertify-title-${nextId++}`
    dialog.setAttribute('aria-labelledby', header.id)
  }
  if (hasButtons) {
    content.id ||= `alertify-message-${nextId++}`
    dialog.setAttribute('aria-describedby', content.id)
    // A prompt's content holds its input, so point the label and the description at the
    // message only; text that contains the input adds the typed value to it.
    // (`ajs-input` is also the class of multiConfirm buttons, hence `input.`.)
    const input = content.querySelector('input.ajs-input')
    const message = content.querySelector('p')
    if (input && message) {
      message.id ||= `alertify-prompt-${nextId++}`
      input.setAttribute('aria-labelledby', message.id)
      dialog.setAttribute('aria-describedby', message.id)
    }
  }
  // ajs-reset buttons are the focus-wrap sentinels, so they stay focusable and only get a name
  instance.elements.commands.close.setAttribute('aria-label', t('Close'))
  instance.elements.reset[0].setAttribute('aria-label', t('Dialog start'))
  instance.elements.reset[1].setAttribute('aria-label', t('Dialog end'))
  // The hook runs before alertify moves focus, so this is the opener.
  if (document.activeElement) {
    openers.set(instance, document.activeElement)
  }
}

/** Alertify returns focus on close, but loses it when the opener cannot take focus; put it back when it is still on the page. */
function restoreOpenerFocus(instance: AlertifyDialogInstance) {
  const opener = openers.get(instance)
  openers.delete(instance)
  if (
    opener instanceof HTMLElement &&
    opener.isConnected &&
    (!document.activeElement || document.activeElement === document.body)
  ) {
    opener.focus()
  }
}

alertify.defaults.hooks.postinit = (instance: AlertifyDialogInstance) => {
  instance.hooks.onshow = () => applyDialogA11y(instance)
  instance.hooks.onclose = () => restoreOpenerFocus(instance)
}
