import { Outlet, ScrollRestoration } from 'react-router'
import { SiteHeader } from '@/components/layout/site-header'

/**
 * App shell shared by every page.
 *
 * Returns:
 *   Header plus the active child route.
 */
export function RootLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  )
}
