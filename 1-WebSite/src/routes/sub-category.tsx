import { useParams } from 'react-router'
import { PageBreadcrumb } from '@/components/layout/page-breadcrumb'
import { NoteGrid } from '@/components/note-card'
import { findCategory, findSub } from '@/content/manifest'
import { useManifest } from '@/content/use-manifest'
import { pageTitle } from '@/lib/site'
import { NotFound } from './not-found'

/**
 * Sub-category page: list of its notes.
 *
 * Returns:
 *   The sub-category page, or 404 for unknown slugs.
 */
export function SubCategoryPage() {
  const params = useParams()
  const category = findCategory(useManifest(), params.category)
  const sub = findSub(category, params.sub)
  if (!category || !sub) return <NotFound />

  return (
    <div className="space-y-8">
      <title>{pageTitle(`${sub.name} - ${category.name}`)}</title>
      <header className="space-y-3">
        <PageBreadcrumb items={[{ label: category.name, to: category.path }, { label: sub.name }]} />
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{sub.name}</h1>
        <p className="text-muted-foreground">{sub.notes.length} 篇筆記</p>
      </header>
      <NoteGrid notes={sub.notes} />
    </div>
  )
}
