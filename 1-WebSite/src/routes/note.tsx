import { useParams } from 'react-router'
import { PageBreadcrumb } from '@/components/layout/page-breadcrumb'
import { Badge } from '@/components/ui/badge'
import { findCategory, findNote, findSub } from '@/content/manifest'
import { useManifest } from '@/content/use-manifest'
import { pageTitle } from '@/lib/site'
import { NotFound } from './not-found'

/**
 * Note page. P1 shows metadata only; rendered markdown, TOC and backlinks arrive in P2.
 *
 * Returns:
 *   The note page, or 404 for unknown slugs.
 */
export function NotePage() {
  const params = useParams()
  const category = findCategory(useManifest(), params.category)
  const sub = findSub(category, params.sub)
  const note = findNote(sub, params.note)
  if (!category || !sub || !note) return <NotFound />

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <title>{pageTitle(note.title)}</title>
      <PageBreadcrumb
        items={[
          { label: category.name, to: category.path },
          { label: sub.name, to: sub.path },
          ...note.breadcrumb.map((label) => ({ label })),
          { label: note.title },
        ]}
      />
      <header className="space-y-3">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{note.title}</h1>
        {note.description && <p className="text-lg text-muted-foreground">{note.description}</p>}
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {note.tags.map((t) => (
            <Badge key={t} variant="secondary">
              {t}
            </Badge>
          ))}
          {note.updated && <span>更新於 {note.updated}</span>}
        </div>
      </header>
      <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
        筆記內文渲染將於 P2 實作。
      </p>
    </article>
  )
}
