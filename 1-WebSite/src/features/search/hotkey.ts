/** Minimal shape of a keyboard event, so the matcher is testable without a DOM. */
export interface HotkeyEvent {
  key: string
  metaKey: boolean
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
  isComposing?: boolean
}

/**
 * Whether a keydown is the search hotkey (⌘K on macOS, Ctrl+K elsewhere — both accepted everywhere).
 *
 * Args:
 *   e: Keyboard event.
 *
 * Returns:
 *   True for ⌘K / Ctrl+K without Alt / Shift, ignoring IME composition.
 */
export function isSearchHotkey(e: HotkeyEvent): boolean {
  // Zhuyin / Pinyin IMEs emit keydowns while composing; never hijack those.
  if (e.isComposing) return false
  return e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey
}

/**
 * Hotkey hint for the current platform.
 *
 * Args:
 *   userAgent: Injected for tests; defaults to the browser UA.
 *
 * Returns:
 *   `⌘K` on Apple platforms, `Ctrl K` otherwise.
 */
export function shortcutLabel(userAgent: string = navigator.userAgent): string {
  return /Mac|iPhone|iPad/.test(userAgent) ? '⌘K' : 'Ctrl K'
}
