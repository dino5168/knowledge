import MiniSearch from 'minisearch'
import { SEARCH_OPTIONS, type SearchDoc, type SearchHitFields } from './options'

export const SEARCH_INDEX_URL = '/content/search-index.json'
const MAX_HITS = 20

export interface SearchHit extends SearchHitFields {
  id: string
}

let indexRequest: Promise<MiniSearch<SearchDoc>> | undefined

/**
 * Fetch and restore the MiniSearch index built by `scripts/content/search.ts`.
 *
 * Shared promise: the panel may open / close many times per page load.
 *
 * Returns:
 *   The restored index.
 *
 * Raises:
 *   Error: When the request fails or the payload cannot be restored.
 */
export function loadSearchIndex(): Promise<MiniSearch<SearchDoc>> {
  indexRequest ??= fetchIndex().catch((err: unknown) => {
    // Reopening the panel retries instead of replaying a cached failure.
    indexRequest = undefined
    throw err
  })
  return indexRequest
}

async function fetchIndex(): Promise<MiniSearch<SearchDoc>> {
  // Same revalidation policy as the manifest, so new notes are searchable right after a deploy.
  const res = await fetch(SEARCH_INDEX_URL, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`無法載入搜尋索引（HTTP ${res.status}）`)
  return MiniSearch.loadJSON<SearchDoc>(await res.text(), SEARCH_OPTIONS)
}

/**
 * Run a query against the index.
 *
 * Args:
 *   index: Restored index.
 *   query: Raw user input.
 *
 * Returns:
 *   Up to 20 hits, best first; empty for blank input.
 */
export function searchNotes(index: MiniSearch<SearchDoc>, query: string): SearchHit[] {
  if (!query.trim()) return []
  return index
    .search(query)
    .slice(0, MAX_HITS)
    .flatMap((r) =>
      isHit(r) ? [{ id: String(r.id), title: r.title, description: r.description, path: r.path, crumb: r.crumb }] : [],
    )
}

// Stored fields come back untyped; guard rather than cast so a stale index can't crash the panel.
function isHit(r: Record<string, unknown>): r is Record<string, unknown> & SearchHitFields {
  return (
    typeof r.title === 'string' &&
    typeof r.path === 'string' &&
    typeof r.crumb === 'string' &&
    typeof r.description === 'string'
  )
}
