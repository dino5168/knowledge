import { Button } from '@/components/ui/button'
import { SITE_NAME } from '@/lib/site'

/**
 * P0 placeholder shell; replaced by router layout in P1.
 *
 * Returns:
 *   The landing placeholder page.
 */
export default function App() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      <h1 className="font-heading text-4xl font-semibold tracking-tight">{SITE_NAME}</h1>
      <p className="text-muted-foreground">網站建置中</p>
      <Button
        variant="outline"
        onClick={() => document.documentElement.classList.toggle('dark')}
      >
        切換主題
      </Button>
    </main>
  )
}
