import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { pageTitle } from '@/lib/site'

/**
 * 404 content rendered inside the layout for unknown paths or missing notes.
 *
 * Returns:
 *   The not-found message.
 */
export function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <title>{pageTitle('找不到頁面')}</title>
      <h1 className="font-heading text-3xl font-semibold">404</h1>
      <p className="text-muted-foreground">找不到這個頁面，可能已移動或改名。</p>
      <Button variant="outline" nativeButton={false} render={<Link to="/" />}>
        回首頁
      </Button>
    </div>
  )
}
