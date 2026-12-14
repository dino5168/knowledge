import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import type { NoteMeta } from '@/content/types'

/**
 * Clickable summary card for a note.
 *
 * Args:
 *   note: Note metadata from the manifest.
 *
 * Returns:
 *   A card linking to the note page.
 */
export function NoteCard({ note }: { note: NoteMeta }) {
  const date = note.updated ?? note.created
  return (
    <Link to={note.path} className="group block rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
      <Card className="h-full transition-colors group-hover:bg-muted/50">
        <CardHeader>
          {note.breadcrumb.length > 0 && (
            <p className="text-xs text-muted-foreground">{note.breadcrumb.join(' / ')}</p>
          )}
          <CardTitle className="group-hover:underline">{note.title}</CardTitle>
          {note.description && <CardDescription className="line-clamp-2">{note.description}</CardDescription>}
        </CardHeader>
        {(note.tags.length > 0 || date) && (
          <CardFooter className="mt-auto flex flex-wrap items-center gap-1.5">
            {note.tags.map((t) => (
              <Badge key={t} variant="secondary">
                {t}
              </Badge>
            ))}
            {date && <time className="ml-auto text-xs text-muted-foreground" dateTime={date}>{date}</time>}
          </CardFooter>
        )}
      </Card>
    </Link>
  )
}

/**
 * Responsive grid of note cards.
 *
 * Args:
 *   notes: Notes to render, in display order.
 *
 * Returns:
 *   The grid, or an empty-state message.
 */
export function NoteGrid({ notes }: { notes: NoteMeta[] }) {
  if (notes.length === 0) return <p className="text-muted-foreground">尚無筆記。</p>
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {notes.map((n) => (
        <NoteCard key={n.id} note={n} />
      ))}
    </div>
  )
}
