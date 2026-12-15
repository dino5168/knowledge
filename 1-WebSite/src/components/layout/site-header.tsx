import { MoonIcon, SunIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useManifest } from '@/content/use-manifest'
import { SearchTrigger } from '@/features/search/search-trigger'
import { SITE_NAME } from '@/lib/site'
import { toggleTheme } from '@/lib/theme'
import { MegaMenu } from './mega-menu'

/**
 * Sticky site header with brand, category mega menu and theme toggle.
 *
 * Returns:
 *   The header element.
 */
export function SiteHeader() {
  const { categories } = useManifest()

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2">
        <Link to="/" className="shrink-0 font-heading text-lg font-semibold tracking-tight">
          {SITE_NAME}
        </Link>
        <div className="min-w-0 flex-1">
          <MegaMenu categories={categories} />
        </div>
        <SearchTrigger />
        {/* Icons swap via the `dark:` variant, so no React state is needed. */}
        <Button variant="ghost" size="icon" aria-label="切換主題" onClick={() => toggleTheme()}>
          <SunIcon className="hidden dark:block" />
          <MoonIcon className="dark:hidden" />
        </Button>
      </div>
    </header>
  )
}
