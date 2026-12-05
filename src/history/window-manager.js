// Payload windows: multiple named payload panels inside the one page, so the
// user can juggle payloads without switching browser tabs. Pure model, no DOM:
// each window owns its payload and its own paste history (like a browser tab
// owns its navigation history). Persistence of payloads lives in app.js; the
// manager only serializes the lightweight list (ids, names, the view each is
// in, active, counter).
import { createPayloadHistory } from './payload-history.js';

export const MAX_WINDOWS = 20;
export const MAX_WINDOW_NAME_LENGTH = 40;

export function createWindowManager() {
  let windows = [];
  let activeId = null;
  let counter = 0;

  function cleanName(name) {
    // Truncate by code point, not UTF-16 unit, so a trailing emoji is never
    // split into a lone surrogate (which renders as U+FFFD).
    return Array.from(String(name ?? '').trim()).slice(0, MAX_WINDOW_NAME_LENGTH).join('');
  }

  function getWindow(id) {
    return windows.find((win) => win.id === id) || null;
  }

  function getActive() {
    return getWindow(activeId) || windows[0] || null;
  }

  // Per-window UI state: where the user left the window (text scroll and
  // cursor, tree scroll and expansion). Ephemeral — never serialized; a
  // fresh session starts every window at the top.
  function freshUiState() {
    return {
      text: { scrollTop: 0, scrollLeft: 0, selStart: 0, selEnd: 0 },
      tree: { scrollTop: 0, openPaths: [] },
      // Each window keeps its own search in each view.
      search: {
        text: { query: '', caseSensitive: false },
        tree: { query: '', caseSensitive: false },
      },
    };
  }

  // The lowest number not in use. Ids keep counting up so they stay unique, but
  // the name someone reads shouldn't say "Window 21" when only one is open.
  function nextDefaultName() {
    let number = 1;
    while (windows.some((win) => win.name === `Window ${number}`)) number += 1;
    return `Window ${number}`;
  }

  // Creates a window (does not activate it); returns null at the cap.
  // The history starts seeded with the initial payload when there is one.
  function newWindow(name, payload = '') {
    if (windows.length >= MAX_WINDOWS) return null;
    counter += 1;
    const text = String(payload ?? '');
    const win = {
      id: `window-${counter}`,
      name: cleanName(name) || nextDefaultName(),
      payload: text,
      history: createPayloadHistory(),
      ui: freshUiState(),
      // The view this window was left in: Text or Tree, and whether Compare is
      // open over it. A new window starts in Text.
      view: 'text',
      comparing: false,
    };
    if (text) win.history.push(text);
    windows.push(win);
    if (!activeId) activeId = win.id;
    return win;
  }

  // Rebuilds one window from persisted metadata; payloads are restored by
  // the caller through the payload argument. Lists saved before windows had
  // their own view leave view and comparing unset for the caller to settle.
  function restoreWindow(id, name, payload = '', { view, comparing } = {}) {
    if (getWindow(id) || windows.length >= MAX_WINDOWS) return null;
    const text = String(payload ?? '');
    const win = {
      id: String(id),
      name: cleanName(name) || 'Window',
      payload: text,
      history: createPayloadHistory(),
      ui: freshUiState(),
      view: view === 'tree' || view === 'text' ? view : null,
      comparing: typeof comparing === 'boolean' ? comparing : undefined,
    };
    if (text) win.history.push(text);
    windows.push(win);
    if (!activeId) activeId = win.id;
    return win;
  }

  function setActive(id) {
    if (!getWindow(id)) return false;
    activeId = id;
    return true;
  }

  function setCounter(value) {
    if (Number.isFinite(value) && value >= counter) counter = Math.floor(value);
  }

  // Blank names are ignored so a cancelled rename keeps the old name.
  function renameWindow(id, name) {
    const win = getWindow(id);
    const clean = cleanName(name);
    if (!win || !clean || clean === win.name) return false;
    win.name = clean;
    return true;
  }

  // Closing the active window activates its neighbour (next, else previous).
  // The last window cannot be closed; the caller clears it instead.
  function closeWindow(id) {
    const index = windows.findIndex((win) => win.id === id);
    if (index < 0) return null;
    if (windows.length === 1) return { closed: false };
    const [removed] = windows.splice(index, 1);
    let activateId = activeId;
    if (removed.id === activeId) {
      activateId = (windows[index] || windows[index - 1]).id;
      activeId = activateId;
    }
    return { closed: true, removed, activateId };
  }

  // Reorders a window: removes it and reinserts at toIndex (clamped into
  // range, so toIndex may be an insertion point past the end). The index is
  // interpreted after removal, matching drag-and-drop insertion math.
  // Returns true when the order actually changed.
  function moveWindow(id, toIndex) {
    const from = windows.findIndex((win) => win.id === id);
    if (from < 0) return false;
    const [win] = windows.splice(from, 1);
    const clamped = Math.max(0, Math.min(toIndex, windows.length));
    windows.splice(clamped, 0, win);
    return clamped !== from;
  }

  function toJSON() {
    return {
      windows: windows.map((win) => ({ id: win.id, name: win.name, view: win.view, comparing: win.comparing })),
      activeId,
      counter,
    };
  }

  return {
    newWindow,
    restoreWindow,
    getWindow,
    getActive,
    setActive,
    setCounter,
    renameWindow,
    closeWindow,
    moveWindow,
    toJSON,
    get windows() { return windows; },
    get activeId() { return activeId; },
    get size() { return windows.length; },
  };
}
