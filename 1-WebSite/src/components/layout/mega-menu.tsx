import { useState } from 'react'
import { Link } from 'react-router'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu'
import type { Category } from '@/content/types'

/** Notes shown per sub-category column before the "more" link. */
const NOTES_PER_SUB = 5

interface MegaMenuProps {
  categories: Category[]
}

/**
 * Header menu: one trigger per category, opening a panel of its sub-categories and top notes.
 *
 * Args:
 *   categories: Categories from the manifest, already in display order.
 *
 * Returns:
 *   The navigation menu element.
 */
export function MegaMenu({ categories }: MegaMenuProps) {
  // Controlled so a link click closes the panel; client-side navigation never unmounts the menu.
  const [open, setOpen] = useState<string | null>(null)
  const close = () => setOpen(null)

  return (
    <NavigationMenu className="max-w-full" value={open} onValueChange={setOpen}>
      <NavigationMenuList className="flex-wrap justify-start">
        {categories.map((cat) => (
          <NavigationMenuItem key={cat.slug} value={cat.slug}>
            <NavigationMenuTrigger>{cat.name}</NavigationMenuTrigger>
            <NavigationMenuContent>
              <div className="grid w-[min(90vw,44rem)] gap-x-4 gap-y-3 p-3 sm:grid-cols-2 md:grid-cols-3">
                {cat.subs.map((sub) => (
                  <section key={sub.slug} className="min-w-0">
                    <NavigationMenuLink
                      onClick={close}
                      render={<Link to={sub.path} />}
                      className="font-medium text-foreground"
                    >
                      {sub.name}
                      <span className="ml-auto text-xs text-muted-foreground">{sub.notes.length}</span>
                    </NavigationMenuLink>
                    <ul className="mt-1 border-l pl-2">
                      {sub.notes.slice(0, NOTES_PER_SUB).map((note) => (
                        <li key={note.id}>
                          <NavigationMenuLink
                            onClick={close}
                            render={<Link to={note.path} />}
                            className="truncate py-1 text-muted-foreground hover:text-foreground"
                          >
                            <span className="truncate">{note.title}</span>
                          </NavigationMenuLink>
                        </li>
                      ))}
                      {sub.notes.length > NOTES_PER_SUB && (
                        <li>
                          <NavigationMenuLink
                            onClick={close}
                            render={<Link to={sub.path} />}
                            className="py-1 text-xs text-primary"
                          >
                            查看全部 {sub.notes.length} 篇 →
                          </NavigationMenuLink>
                        </li>
                      )}
                    </ul>
                  </section>
                ))}
              </div>
              <div className="border-t px-3 py-2">
                <NavigationMenuLink
                  onClick={close}
                  render={<Link to={cat.path} />}
                  className="text-sm text-primary"
                >
                  {cat.name} 總覽 →
                </NavigationMenuLink>
              </div>
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  )
}
