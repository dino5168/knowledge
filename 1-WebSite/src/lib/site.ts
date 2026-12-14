/** Display name of the site; final name still pending (see Progress.md). */
export const SITE_NAME = '知識庫'

/**
 * Build a document title with the site name suffix.
 *
 * Args:
 *   page: Page-specific title; empty or whitespace yields the bare site name.
 *
 * Returns:
 *   The composed `<title>` string.
 */
export function pageTitle(page?: string): string {
  const trimmed = page?.trim()
  return trimmed ? `${trimmed} | ${SITE_NAME}` : SITE_NAME
}
