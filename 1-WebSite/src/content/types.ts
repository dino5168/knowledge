/**
 * Content contract shared by the build script (`scripts/content/*`) and the SPA.
 * Pure types only — this file is compiled under both tsconfig.app and tsconfig.node.
 */

export interface NoteMeta {
  /** Stable id: short hash of the vault-relative source path. */
  id: string
  /** URL segment derived from the filename (prefix stripped, spaces → `-`). */
  slug: string
  /** Absolute site path, e.g. `/AI/LLM/Prompt-Engineering`. Not URI-encoded. */
  path: string
  title: string
  description: string
  tags: string[]
  /** Explicit sort key from frontmatter; `null` sorts after numbered notes. */
  order: number | null
  /** `YYYY-MM-DD` or `null` when missing. */
  created: string | null
  updated: string | null
  /** Folder names below the sub-category (notes nested deeper than level 2). */
  breadcrumb: string[]
  /** Vault-relative source path with forward slashes. */
  source: string
}

export interface SubCategory {
  slug: string
  name: string
  path: string
  notes: NoteMeta[]
}

export interface Category {
  slug: string
  name: string
  path: string
  subs: SubCategory[]
}

export interface Manifest {
  generatedAt: string
  categories: Category[]
}
