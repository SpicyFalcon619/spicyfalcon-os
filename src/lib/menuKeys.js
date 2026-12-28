import { useEffect, useRef } from 'react';

// Open menus, the deepest last. Only that one hears the keyboard.
const stack = [];
export const menuIsOpen = () => stack.length > 0;
const hear = (e) => {
  if (!stack.length || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Shift') return;
  if (stack.at(-1).current(e) !== false) { e.preventDefault(); e.stopImmediatePropagation(); }
};
export const useMenuKeys = (handler, on = true) => {
  const ref = useRef(handler);
  useEffect(() => { ref.current = handler; });
  useEffect(() => {
    if (!on) return undefined;
    if (!stack.length) window.addEventListener('keydown', hear, true);
    stack.push(ref);
    return () => { stack.splice(stack.indexOf(ref), 1); if (!stack.length) window.removeEventListener('keydown', hear, true); };
  }, [on]);
};
