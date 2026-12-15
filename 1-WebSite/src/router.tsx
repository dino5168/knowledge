import { createBrowserRouter } from 'react-router'
import { loadManifest } from '@/content/manifest'
import { ROOT_ROUTE_ID } from '@/content/use-manifest'
import { CategoryPage } from '@/routes/category'
import { HomePage } from '@/routes/home'
import { NotFound } from '@/routes/not-found'
import { NotePage } from '@/routes/note'
import { noteLoader } from '@/routes/note-loader'
import { RootError } from '@/routes/root-error'
import { RootLayout } from '@/routes/root-layout'
import { SubCategoryPage } from '@/routes/sub-category'

export const router = createBrowserRouter([
  {
    id: ROOT_ROUTE_ID,
    path: '/',
    loader: loadManifest,
    Component: RootLayout,
    ErrorBoundary: RootError,
    // Manifest is tiny; render nothing rather than a flashing spinner while it loads.
    HydrateFallback: () => null,
    children: [
      { index: true, Component: HomePage },
      { path: ':category', Component: CategoryPage },
      { path: ':category/:sub', Component: SubCategoryPage },
      { path: ':category/:sub/:note', loader: noteLoader, Component: NotePage },
      { path: '*', Component: NotFound },
    ],
  },
])
