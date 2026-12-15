import { Link, useLoaderData, useParams } from 'react-router'
import { PageBreadcrumb } from '@/components/layout/page-breadcrumb'
import { NoteHtml } from '@/components/note/note-html'
import { NoteSidebar } from '@/components/note/note-sidebar'
import { NoteToc } from '@/components/note/note-toc'
import { Badge } from '@/components/ui/badge'
import { findCategory, findSub } from '@/content/manifest'
import { useManifest } from '@/content/use-manifest'
import { pageTitle } from '@/lib/site'
import { NotFound } from './not-found'
import type { noteLoader } from './note-loader'

/**
 * Note page: sibling sidebar, rendered body, TOC and backlinks.
 *
 * Returns:
 *   The note page, or 404 for unknown slugs.
 */
export function NotePage() {
  const content = useLoaderData<typeof noteLoader>()
  const params = useParams()
  const category = findCategory(useManifest(), params.category)
  const sub = findSub(category, params.sub)
  if (!content || !category || !sub) return <NotFound />
  const { meta: note, html, toc, backlinks } = content

  return (
    <div className="grid gap-10 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,1fr)_13rem]">
      <title>{pageTitle(note.title)}</title>
      <aside className="hidden lg:block">
        <NoteSidebar sub={sub} className="sticky top-20 max-h-[calc(100svh-6rem)] overflow-y-auto" />
      </aside>

      <article className="min-w-0 space-y-8">
        <header className="space-y-3">
          <PageBreadcrumb
            items={[
              { label: category.name, to: category.path },
              { label: sub.name, to: sub.path },
              ...note.breadcrumb.map((label) => ({ label })),
              { label: note.title },
            ]}
          />
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{note.title}</h1>
          {note.description && <p className="text-lg text-muted-foreground">{note.description}</p>}
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {note.tags.map((t) => (
              <Badge key={t} variant="secondary">
                {t}
              </Badge>
            ))}
            {note.updated && <time dateTime={note.updated}>更新於 {note.updated}</time>}
          </div>
        </header>

        {toc.length > 0 && (
          <details className="rounded-lg border px-4 py-3 xl:hidden">
            <summary className="cursor-pointer text-sm font-medium">目錄</summary>
            <NoteToc key={note.id} items={toc} className="mt-3 [&>p]:hidden" />
          </details>
        )}

        <NoteHtml html={html} />

        {backlinks.length > 0 && (
          <section aria-labelledby="backlinks" className="space-y-3 border-t pt-6">
            <h2 id="backlinks" className="text-sm font-medium text-muted-foreground">
              連結到此筆記（{backlinks.length}）
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {backlinks.map((b) => (
                <li key={b.id}>
                  <Link to={b.path} className="block rounded-lg border p-4 transition-colors hover:bg-muted/50">
                    <p className="font-medium">{b.title}</p>
                    {b.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{b.description}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>

      <aside className="hidden xl:block">
        <NoteToc key={note.id} items={toc} className="sticky top-20 max-h-[calc(100svh-6rem)] overflow-y-auto" />
      </aside>
    </div>
  )
}
