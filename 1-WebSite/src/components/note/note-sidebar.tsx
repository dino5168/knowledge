import { NavLink } from 'react-router'
import type { SubCategory } from '@/content/types'
import { cn } from '@/lib/utils'

/**
 * Sibling notes of the current sub-category.
 *
 * Args:
 *   sub: Sub-category of the note being read.
 *   className: Extra classes for the `<nav>`.
 *
 * Returns:
 *   The sidebar nav.
 */
export function NoteSidebar({ sub, className }: { sub: SubCategory; className?: string }) {
  return (
    <nav aria-label={`${sub.name} 筆記`} className={cn('text-sm', className)}>
      <NavLink to={sub.path} end className="mb-3 block font-medium hover:underline">
        {sub.name}
      </NavLink>
      <ul className="space-y-0.5">
        {sub.notes.map((n) => (
          <li key={n.id}>
            <NavLink
              to={n.path}
              end
              className={({ isActive }) =>
                cn(
                  'block rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                  isActive && 'bg-muted font-medium text-foreground',
                )
              }
            >
              {n.title}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
