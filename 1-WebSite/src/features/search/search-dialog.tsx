import type MiniSearch from 'minisearch'
import { FileTextIcon } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import type { SearchDoc } from './options'
import { loadSearchIndex, searchNotes } from './search-index'

type IndexState =
  | { status: 'loading' }
  | { status: 'ready'; index: MiniSearch<SearchDoc> }
  | { status: 'error'; message: string }

interface SearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * ⌘K full-text search panel. Lazy-loaded so MiniSearch stays out of the main bundle.
 *
 * Args:
 *   open: Whether the panel is shown.
 *   onOpenChange: Called when the panel requests to open / close.
 *
 * Returns:
 *   The command dialog.
 */
export default function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [state, setState] = useState<IndexState>({ status: 'loading' })

  useEffect(() => {
    if (!open || state.status !== 'loading') return
    let cancelled = false
    loadSearchIndex().then(
      (index) => {
        if (!cancelled) setState({ status: 'ready', index })
      },
      (err: unknown) => {
        if (!cancelled) setState({ status: 'error', message: err instanceof Error ? err.message : String(err) })
      },
    )
    return () => {
      cancelled = true
    }
  }, [open, state.status])

  const hits = useMemo(
    () => (state.status === 'ready' ? searchNotes(state.index, deferredQuery) : []),
    [state, deferredQuery],
  )

  // cmdk keeps the old highlight while that item is still listed, so Enter after editing the
  // query would open a stale hit; always re-highlight the best match when results change.
  const [selected, setSelected] = useState('')
  const [prevHits, setPrevHits] = useState(hits)
  if (prevHits !== hits) {
    setPrevHits(hits)
    setSelected(hits[0]?.id ?? '')
  }

  const handleOpenChange = (next: boolean) => {
    // Reopening after a failed fetch retries (loadSearchIndex drops cached failures).
    if (next && state.status === 'error') setState({ status: 'loading' })
    onOpenChange(next)
  }

  const select = (path: string) => {
    onOpenChange(false)
    setQuery('')
    void navigate(path)
  }

  const emptyText =
    state.status === 'loading'
      ? '載入索引中…'
      : state.status === 'error'
        ? state.message
        : query.trim()
          ? '找不到符合的筆記'
          : '輸入關鍵字開始搜尋（中英文皆可）'

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="搜尋筆記"
      description="輸入中文或英文關鍵字搜尋所有筆記"
      className="sm:max-w-xl"
    >
      {/* MiniSearch already ranks hits; cmdk's built-in filter would re-sort and drop them. */}
      <Command shouldFilter={false} value={selected} onValueChange={setSelected}>
        <CommandInput value={query} onValueChange={setQuery} placeholder="搜尋筆記…" />
        <CommandList className="max-h-[60svh]">
          <CommandEmpty>{emptyText}</CommandEmpty>
          {hits.map((hit) => (
            <CommandItem key={hit.id} value={hit.id} onSelect={() => select(hit.path)} className="items-start">
              <FileTextIcon className="mt-0.5 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="truncate font-medium">{hit.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{hit.crumb}</span>
                </div>
                {hit.description && (
                  <p className="line-clamp-1 text-xs text-muted-foreground">{hit.description}</p>
                )}
              </div>
            </CommandItem>
          ))}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
