import { SearchIcon } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { isSearchHotkey, shortcutLabel } from './hotkey'

const importDialog = () => import('./search-dialog')
const SearchDialog = lazy(importDialog)

/**
 * Header search button plus the global ⌘K / Ctrl+K hotkey.
 *
 * The dialog chunk (cmdk + MiniSearch) is fetched on first hover / focus / hotkey,
 * and stays mounted afterwards so its loaded index survives close / reopen.
 *
 * Returns:
 *   The trigger button and, once used, the search dialog.
 */
export function SearchTrigger() {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isSearchHotkey(e)) return
      // Override the browser's own Ctrl+K (focus address / search bar).
      e.preventDefault()
      setMounted(true)
      setOpen((o) => !o)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const prefetch = () => void importDialog()

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="gap-2 text-muted-foreground"
        aria-label="搜尋筆記"
        onPointerEnter={prefetch}
        onFocus={prefetch}
        onClick={() => {
          setMounted(true)
          setOpen(true)
        }}
      >
        <SearchIcon />
        <span className="hidden sm:inline">搜尋…</span>
        <kbd className="hidden rounded border bg-muted px-1.5 font-mono text-[10px] sm:inline">{shortcutLabel()}</kbd>
      </Button>
      {mounted && (
        <Suspense fallback={null}>
          <SearchDialog open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  )
}
