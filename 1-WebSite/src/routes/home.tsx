import { Link } from 'react-router'
import { NoteGrid } from '@/components/note-card'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { allNotes, countNotes, recentNotes } from '@/content/manifest'
import { useManifest } from '@/content/use-manifest'
import { pageTitle, SITE_NAME } from '@/lib/site'

const RECENT_LIMIT = 6

/**
 * Home page: category cards and recently updated notes (3D hero arrives in P4).
 *
 * Returns:
 *   The home page content.
 */
export function HomePage() {
  const manifest = useManifest()

  return (
    <div className="space-y-12">
      <title>{pageTitle()}</title>
      <section className="space-y-2">
        <h1 className="font-heading text-4xl font-semibold tracking-tight">{SITE_NAME}</h1>
        <p className="text-muted-foreground">個人學習筆記。</p>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-xl font-semibold">分類</h2>
        {manifest.categories.length === 0 ? (
          <p className="text-muted-foreground">尚無分類。於 vault 建立「大分類/中分類/筆記.md」即會出現。</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {manifest.categories.map((cat) => (
              <Link key={cat.slug} to={cat.path} className="group block rounded-xl">
                <Card className="h-full transition-colors group-hover:bg-muted/50">
                  <CardHeader>
                    <CardTitle className="text-lg group-hover:underline">{cat.name}</CardTitle>
                    <CardDescription>
                      {cat.subs.map((s) => s.name).join('、')} · {countNotes(cat)} 篇
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-xl font-semibold">最近更新</h2>
        <NoteGrid notes={recentNotes(allNotes(manifest), RECENT_LIMIT)} />
      </section>
    </div>
  )
}
