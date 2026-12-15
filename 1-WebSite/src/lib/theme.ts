/** localStorage key; also read by the inline script in `index.html` before first paint. */
export const THEME_STORAGE_KEY = 'theme'

export type Theme = 'light' | 'dark'

/**
 * Flip between light and dark and persist the choice.
 *
 * Dark is the site default (set on `<html>` in `index.html`); only an explicit
 * user choice is stored, so the default can change later without migrating storage.
 *
 * Args:
 *   root: Element carrying the `dark` class.
 *   storage: Where to persist the choice; `null` when storage is unavailable.
 *
 * Returns:
 *   The theme now in effect.
 */
export function toggleTheme(
  root: Pick<HTMLElement, 'classList'> = document.documentElement,
  storage: Pick<Storage, 'setItem'> | null = getStorage(),
): Theme {
  const next: Theme = root.classList.contains('dark') ? 'light' : 'dark'
  root.classList.toggle('dark', next === 'dark')
  try {
    storage?.setItem(THEME_STORAGE_KEY, next)
  } catch (err) {
    // Quota / privacy-mode errors only cost persistence; the toggle itself still works.
    if (!(err instanceof DOMException)) throw err
  }
  return next
}

function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch (err) {
    // Accessing localStorage throws SecurityError when site data is blocked.
    if (err instanceof DOMException) return null
    throw err
  }
}
