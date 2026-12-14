import { Link, useParams } from 'react-router'
import { PageBreadcrumb } from '@/components/layout/page-breadcrumb'
import { NoteGrid } from '@/components/note-card'
import { countNotes, findCategory } from '@/content/manifest'
import { useManifest } from '@/content/use-manifest'
import { pageTitle } from '@/lib/site'
import { NotFound } from './not-found'

/**
 * Category overview: every sub-category with its notes.
 *
 * Returns:
 *   The category page, or 404 for unknown slugs.
 */
export function CategoryPage() {
  const params = useParams()
  const category = findCategory(useManifest(), params.category)
  if (!category) return <NotFound />

  return (
    <div className="space-y-10">
      <title>{pageTitle(category.name)}</title>
      <header className="space-y-3">
        <PageBreadcrumb items={[{ label: category.name }]} />
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{category.name}</h1>
        <p className="text-muted-foreground">
          {category.subs.length} 個中分類 · {countNotes(category)} 篇筆記
        </p>
      </header>

      {category.subs.map((sub) => (
        <section key={sub.slug} className="space-y-4">
          <h2 className="font-heading text-xl font-semibold">
            <Link to={sub.path} className="hover:underline">
              {sub.name}
            </Link>
            <span className="ml-2 text-sm font-normal text-muted-foreground">{sub.notes.length} 篇</span>
          </h2>
          <NoteGrid notes={sub.notes} />
        </section>
      ))}
    </div>
  )
}
