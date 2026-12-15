import MiniSearch from 'minisearch'
import type { Manifest, TocItem } from '../../src/content/types.ts'
import { SEARCH_OPTIONS, type SearchDoc } from '../../src/features/search/options.ts'

export interface SearchSource {
  id: string
  toc: TocItem[]
  text: string
}

/**
 * Build the serialized MiniSearch index consumed by the ⌘K panel.
 *
 * Args:
 *   manifest: Content manifest (titles, tags, category names).
 *   sources: Rendered body text and TOC per note id.
 *
 * Returns:
 *   MiniSearch instance ready for `JSON.stringify` (client restores it with `loadJSON`).
 */
export function buildSearchIndex(manifest: Manifest, sources: SearchSource[]): MiniSearch<SearchDoc> {
  const byId = new Map(sources.map((s) => [s.id, s]))
  const docs: SearchDoc[] = manifest.categories.flatMap((c) =>
    c.subs.flatMap((s) =>
      s.notes.map((n) => {
        const src = byId.get(n.id)
        return {
          id: n.id,
          title: n.title,
          description: n.description,
          tags: n.tags.join(' '),
          headings: src?.toc.map((t) => t.text).join(' ') ?? '',
          text: src?.text ?? '',
          path: n.path,
          crumb: `${c.name} / ${s.name}`,
        }
      }),
    ),
  )
  const index = new MiniSearch<SearchDoc>(SEARCH_OPTIONS)
  index.addAll(docs)
  return index
}
