// Every shortcut the desktop answers to. W is the Windows key (Ctrl + Alt stands in for it), Tab with Alt needs the whole keyboard.
export const SHORTCUTS = [
  ['Windows', [
    ['snap-left', ['W', 'Left'], 'Put the window on the left half, or on the right'], ['max', ['W', 'Up'], 'Fill the screen'], ['down', ['W', 'Down'], 'Make it smaller, then put it away'],
    ['home', ['W', 'Home'], 'Put every other window away'], ['desktop', ['W', 'D'], 'Show the desktop, and again to bring it all back'], ['min-all', ['W', 'M'], 'Minimize everything (Shift + M undoes it)'],
    ['peek', ['W', 'Space'], 'Peek at the desktop while you hold it'], ['switch', ['Alt', 'Tab'], 'Switch windows', ['Alt', 'Q']], ['flip', ['W', 'Tab'], 'Flip 3D', ['Ctrl', '`']],
    ['close', ['Alt', 'F4'], 'Close the window, or shut down when there is none', ['Ctrl', 'Alt', 'F4']],
  ]],
  ['Programs', [
    ['start', ['Ctrl', 'Esc'], 'Start menu (with the whole keyboard: the Windows key alone)'], ['number', ['W', '1'], 'Open or switch to the first program on the taskbar, and so on up to 9'], ['taskbar', ['W', 'T'], 'Walk along the taskbar'],
    ['tray', ['W', 'B'], 'Go to the corner with the clock'], ['explorer', ['W', 'E'], 'Computer'], ['run', ['W', 'R'], 'Run'], ['search', ['W', 'F'], 'Search'], ['gadgets', ['W', 'G'], 'Gadgets'],
    ['projector', ['W', 'P'], 'The projector question'], ['mobility', ['W', 'X'], 'Mobility Center: brightness, volume, battery'], ['ease', ['W', 'U'], 'On-Screen Keyboard'],
    ['lock', ['W', 'L'], 'Lock'], ['system', ['W', 'Pause'], 'What is inside this PC'], ['tasks', ['Ctrl', 'Shift', 'Esc'], 'Task Manager'],
  ]],
  ['Files', [
    ['arrows', ['Arrows'], 'Move between icons, files, menus and buttons'], ['letter', ['A to Z'], 'Jump to a name that starts with it'], ['copy', ['Ctrl', 'C'], 'Copy'], ['paste', ['Ctrl', 'V'], 'Paste'],
    ['rename', ['F2'], 'Rename'], ['delete', ['Delete'], 'To the Recycle Bin'], ['back', ['Alt', 'Left'], 'Back (Backspace too)'], ['up', ['Alt', 'Up'], 'One folder up'], ['props', ['Alt', 'Enter'], 'Properties'],
    ['find', ['Ctrl', 'E'], 'Search this folder'], ['menubar', ['F10'], 'The menu of the program'], ['help', ['F1'], 'This list'],
  ]],
];
