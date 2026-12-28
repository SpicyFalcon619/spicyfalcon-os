export const typingIn = (n = document.activeElement) => !!n && (n.tagName === 'TEXTAREA' || n.tagName === 'SELECT' || n.isContentEditable
  || (n.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|color)$/.test(n.type)));

/** Put text where the caret is, as if it had been typed. React and undo both notice. */
export const insert = (text) => document.execCommand('insertText', false, text);

const CODES = { ' ': 'Space', Enter: 'Enter', Backspace: 'Backspace' };
/** Press a key that no finger pressed: the On-Screen Keyboard's side of the bargain. */
export const press = (key, mods = {}, code = CODES[key] || key) => {
  const at = document.activeElement || document.body;
  const init = { key, code, bubbles: true, cancelable: true, ctrlKey: !!mods.ctrl, altKey: !!mods.alt, shiftKey: !!mods.shift, metaKey: !!mods.win };
  const go = at.dispatchEvent(new KeyboardEvent('keydown', init));
  if (go && !mods.ctrl && !mods.alt && !mods.win) {
    const text = typingIn(at);
    if (text && key.length === 1) insert(key);
    else if (text && key === 'Backspace') document.execCommand('delete');
    else if (text && key === 'Delete') document.execCommand('forwardDelete');
    else if (key === 'Enter' && at.tagName === 'TEXTAREA') insert('\n');
    else if (key === 'Enter' && at.form) at.form.requestSubmit();
    else if ((key === 'Enter' || key === ' ') && at.tagName === 'BUTTON') at.click();
    else if (text && at.setSelectionRange && /^Arrow(Left|Right)$/.test(key)) {
      const to = Math.max(0, at.selectionStart + (key === 'ArrowLeft' ? -1 : 1));
      at.setSelectionRange(to, to);
    }
  } else if (go && mods.ctrl && typingIn(at) && key === 'a') at.select?.();
  at.dispatchEvent(new KeyboardEvent('keyup', init));
};
