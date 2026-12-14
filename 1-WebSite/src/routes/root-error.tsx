import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { Button } from '@/components/ui/button'

/**
 * Root error boundary; rendered without the header since the manifest may be unavailable.
 *
 * Returns:
 *   A full-page error message.
 */
export function RootError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : '未知錯誤'

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-heading text-2xl font-semibold">發生錯誤</h1>
      <p className="text-muted-foreground">{message}</p>
      <Button nativeButton={false} render={<Link to="/" reloadDocument />}>回首頁</Button>
    </main>
  )
}
