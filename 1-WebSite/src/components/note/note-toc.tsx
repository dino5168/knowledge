import { useEffect, useMemo, useState } from 'react'
import type { TocItem } from '@/content/types'
import { cn } from '@/lib/utils'

/**
 * Track which heading is currently being read.
 *
 * Args:
 *   ids: Heading ids in document order.
 *
 * Returns:
 *   Id of the active heading, or `undefined` before any heading is reached.
 */
function useActiveHeading(ids: string[]): string | undefined {
  const [active, setActive] = useState<string>()

  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el)
    if (els.length === 0) return undefined
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id)
          else visible.delete(e.target.id)
        }
        // Topmost visible heading wins; keep the previous one while scrolling through long sections.
        const first = ids.find((id) => visible.has(id))
        if (first) setActive(first)
      },
      // Band just below the sticky header down to ~30% of the viewport.
      { rootMargin: '-64px 0px -70% 0px' },
    )
    for (const el of els) observer.observe(el)
    return () => observer.disconnect()
  }, [ids])

  return active
}

/**
 * Table of contents (h2 / h3) with scroll-spy highlighting.
 *
 * Args:
 *   items: TOC entries from the note payload.
 *   className: Extra classes for the `<nav>`.
 *
 * Returns:
 *   The TOC nav, or `null` when the note has no headings.
 */
export function NoteToc({ items, className }: { items: TocItem[]; className?: string }) {
  // Stable array identity per payload so the observer is not rebuilt on every render.
  const ids = useMemo(() => items.map((i) => i.id), [items])
  const active = useActiveHeading(ids)

  if (items.length === 0) return null
  return (
    <nav aria-label="目錄" className={cn('text-sm', className)}>
      <p className="mb-3 font-medium">目錄</p>
      <ul className="space-y-1.5 border-l">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${encodeURIComponent(item.id)}`}
              className={cn(
                '-ml-px block border-l border-transparent py-0.5 text-muted-foreground transition-colors hover:text-foreground',
                item.depth === 2 ? 'pl-3' : 'pl-6',
                active === item.id && 'border-foreground font-medium text-foreground',
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
