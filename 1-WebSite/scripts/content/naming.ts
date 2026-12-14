// Ordering prefix such as `01-`, `2_`, `10. ` — only used for sorting, never displayed.
const ORDER_PREFIX_RE = /^\d+[-_.\s]+(?=\S)/

/**
 * Strip the ordering prefix from a folder or file name.
 *
 * Args:
 *   name: Raw folder/file name without extension.
 *
 * Returns:
 *   The human-readable display name.
 */
export function displayName(name: string): string {
  return name.replace(ORDER_PREFIX_RE, '').trim()
}

/**
 * Convert a display name into a URL path segment.
 *
 * CJK characters are kept (browsers percent-encode them transparently);
 * only whitespace and URL-reserved characters are normalised.
 *
 * Args:
 *   name: Display name (prefix already stripped).
 *
 * Returns:
 *   A path segment safe to place between `/`.
 */
export function toSlug(name: string): string {
  return name
    .trim()
    .replace(/[/\\?#%&]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
}

/**
 * Compare names with natural numeric ordering (`2-` before `10-`).
 *
 * Args:
 *   a: First name.
 *   b: Second name.
 *
 * Returns:
 *   Negative, zero, or positive per `Array.prototype.sort` contract.
 */
export function compareNames(a: string, b: string): number {
  return a.localeCompare(b, 'zh-Hant', { numeric: true, sensitivity: 'base' })
}
