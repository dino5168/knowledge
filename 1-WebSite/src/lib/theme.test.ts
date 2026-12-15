import { describe, expect, it, vi } from 'vitest'
import { THEME_STORAGE_KEY, toggleTheme } from './theme'

function fakeRoot(dark: boolean) {
  const classes = new Set(dark ? ['dark'] : [])
  const classList = {
    contains: (c: string) => classes.has(c),
    toggle: (c: string, force?: boolean) => {
      const on = force ?? !classes.has(c)
      if (on) classes.add(c)
      else classes.delete(c)
      return on
    },
  } as unknown as DOMTokenList
  return { classList }
}

describe('toggleTheme', () => {
  it('flips dark ↔ light and persists the choice', () => {
    const root = fakeRoot(true)
    const storage = { setItem: vi.fn() }
    expect(toggleTheme(root, storage)).toBe('light')
    expect(root.classList.contains('dark')).toBe(false)
    expect(storage.setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'light')
    expect(toggleTheme(root, storage)).toBe('dark')
    expect(root.classList.contains('dark')).toBe(true)
  })

  it('still toggles when storage is unavailable or full', () => {
    const root = fakeRoot(false)
    expect(toggleTheme(root, null)).toBe('dark')
    const full = {
      setItem: () => {
        throw new DOMException('quota', 'QuotaExceededError')
      },
    }
    expect(toggleTheme(root, full)).toBe('light')
  })
})
