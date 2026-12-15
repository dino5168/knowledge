import type { LoaderFunctionArgs } from 'react-router'
import { findCategory, findNote, findSub, loadManifest, loadNoteContent } from '@/content/manifest'
import type { NoteContent } from '@/content/types'

/**
 * Load the rendered note for `/:category/:sub/:note`.
 *
 * Kept apart from the page component so Fast Refresh can hot-swap the component.
 *
 * Args:
 *   args: Router loader args; params are already URI-decoded.
 *
 * Returns:
 *   The note payload, or `null` for unknown slugs (rendered as 404).
 *
 * Raises:
 *   Error: When the note JSON cannot be fetched (handled by the root ErrorBoundary).
 */
export async function noteLoader({ params }: LoaderFunctionArgs): Promise<NoteContent | null> {
  const manifest = await loadManifest()
  const note = findNote(findSub(findCategory(manifest, params.category), params.sub), params.note)
  return note ? loadNoteContent(note.id) : null
}
