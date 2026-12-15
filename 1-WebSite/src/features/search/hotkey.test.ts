import { describe, expect, it } from 'vitest'
import { isSearchHotkey, shortcutLabel } from './hotkey'

const ev = (over: Partial<Parameters<typeof isSearchHotkey>[0]>) => ({
  key: 'k',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...over,
})

describe('isSearchHotkey', () => {
  it('accepts ⌘K and Ctrl+K (any letter case)', () => {
    expect(isSearchHotkey(ev({ metaKey: true }))).toBe(true)
    expect(isSearchHotkey(ev({ ctrlKey: true, key: 'K' }))).toBe(true)
  })

  it('rejects plain K, extra modifiers and IME composition', () => {
    expect(isSearchHotkey(ev({}))).toBe(false)
    expect(isSearchHotkey(ev({ ctrlKey: true, shiftKey: true }))).toBe(false)
    expect(isSearchHotkey(ev({ ctrlKey: true, altKey: true }))).toBe(false)
    expect(isSearchHotkey(ev({ ctrlKey: true, isComposing: true }))).toBe(false)
  })
})

describe('shortcutLabel', () => {
  it('shows ⌘K on Apple platforms and Ctrl K elsewhere', () => {
    expect(shortcutLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('⌘K')
    expect(shortcutLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Ctrl K')
  })
})
