import { existsSync, statSync } from 'node:fs'
import path from 'node:path'
import type { NoteMeta } from '../../src/content/types.ts'

/** Extensions served as embeddable assets; anything else is never copied out of the vault. */
const ASSET_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg'])

export const ASSET_URL_PREFIX = '/content/assets/'

/**
 * Resolve wikilink / relative-link targets to notes.
 *
 * Mirrors Obsidian's "shortest path" resolution: a bare name matches by file
 * name anywhere in the vault; a name containing `/` matches by path suffix.
 */
export interface NoteResolver {
  /**
   * Args:
   *   target: Link target as written (`Note`, `Folder/Note`, `Note.md`).
   *   from: Note containing the link; breaks ties in favour of nearby notes.
   *
   * Returns:
   *   The resolved note, or `undefined` when nothing matches.
   */
  byName(target: string, from: NoteMeta): NoteMeta | undefined
  /**
   * Args:
   *   vaultPath: Vault-relative path with forward slashes (already resolved against the linking note).
   *
   * Returns:
   *   The note at exactly that path, or `undefined`.
   */
  byPath(vaultPath: string): NoteMeta | undefined
}

/**
 * Build a resolver over all notes in the manifest.
 *
 * Args:
 *   notes: Every note of the vault.
 *
 * Returns:
 *   A resolver with name and exact-path lookups.
 */
export function createNoteResolver(notes: NoteMeta[]): NoteResolver {
  const bySource = new Map(notes.map((n) => [n.source.toLowerCase(), n]))
  const byStem = new Map<string, NoteMeta[]>()
  for (const n of notes) {
    const key = stem(n.source).toLowerCase()
    byStem.set(key, [...(byStem.get(key) ?? []), n])
  }

  return {
    byName(target, from) {
      const t = normalizeTarget(target).toLowerCase()
      if (!t) return undefined
      let candidates: NoteMeta[]
      if (t.includes('/')) {
        candidates = notes.filter((n) => {
          const s = withoutMd(n.source).toLowerCase()
          return s === t || s.endsWith(`/${t}`)
        })
      } else {
        candidates = byStem.get(t) ?? notes.filter((n) => n.title.toLowerCase() === t)
      }
      return pickClosest(candidates, from)
    },
    byPath(vaultPath) {
      return bySource.get(vaultPath.toLowerCase())
    },
  }
}

/**
 * Resolve image targets to files inside the vault and track which ones must be published.
 *
 * Paths are untrusted author input: anything escaping the vault, missing, or
 * not an allow-listed image type is rejected.
 */
export interface AssetResolver {
  /**
   * Args:
   *   target: Target as written (`assets/x.png`, `x.png`, `../img/x.png`).
   *   from: Note containing the embed.
   *
   * Returns:
   *   Public URL (URI-encoded) of the asset, or `undefined` if it cannot be served.
   */
  resolve(target: string, from: NoteMeta): string | undefined
  /** Vault-relative paths of every asset resolved so far. */
  readonly used: ReadonlySet<string>
}

/**
 * Create an asset resolver rooted at the vault.
 *
 * Args:
 *   vaultRoot: Absolute vault path.
 *
 * Returns:
 *   The resolver; its `used` set drives the copy step of the build.
 */
export function createAssetResolver(vaultRoot: string): AssetResolver {
  const used = new Set<string>()
  const root = path.resolve(vaultRoot)

  return {
    used,
    resolve(target, from) {
      const clean = safeDecode(target.trim().replace(/\\/g, '/'))
      if (!clean || /^[a-z]+:/i.test(clean) || !ASSET_EXTENSIONS.has(path.extname(clean).toLowerCase())) {
        return undefined
      }
      const noteDir = path.dirname(path.join(root, from.source))
      // Obsidian bare names (`![[x.png]]`) usually live in the sibling `assets/` folder.
      const tries = clean.includes('/')
        ? [path.resolve(noteDir, clean)]
        : [path.resolve(noteDir, 'assets', clean), path.resolve(noteDir, clean)]

      for (const abs of tries) {
        const rel = path.relative(root, abs)
        if (rel.startsWith('..') || path.isAbsolute(rel)) continue
        if (!existsSync(abs) || !statSync(abs).isFile()) continue
        const vaultRel = rel.split(path.sep).join('/')
        used.add(vaultRel)
        return toAssetUrl(vaultRel)
      }
      return undefined
    },
  }
}

/**
 * Build the public URL of a vault asset.
 *
 * Args:
 *   vaultRel: Vault-relative path with forward slashes.
 *
 * Returns:
 *   URI-encoded URL under `/content/assets/`.
 */
export function toAssetUrl(vaultRel: string): string {
  return ASSET_URL_PREFIX + vaultRel.split('/').map(encodeURIComponent).join('/')
}

/**
 * Strip a trailing `.md` and normalise separators of a link target.
 *
 * Args:
 *   target: Raw link target.
 *
 * Returns:
 *   Target without extension, leading `./` or `/`.
 */
export function normalizeTarget(target: string): string {
  return withoutMd(safeDecode(target.trim()).replace(/\\/g, '/').replace(/^\.?\//, ''))
}

function withoutMd(p: string): string {
  return p.replace(/\.md$/i, '')
}

function stem(source: string): string {
  return withoutMd(source.slice(source.lastIndexOf('/') + 1))
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch (err) {
    if (err instanceof URIError) return s
    throw err
  }
}

// Same folder first, then same sub-category, then vault order — deterministic and close to Obsidian.
function pickClosest(candidates: NoteMeta[], from: NoteMeta): NoteMeta | undefined {
  if (candidates.length <= 1) return candidates[0]
  const dir = (n: NoteMeta) => n.source.slice(0, n.source.lastIndexOf('/'))
  const subPath = (n: NoteMeta) => n.path.slice(0, n.path.lastIndexOf('/'))
  return (
    candidates.find((n) => dir(n) === dir(from)) ??
    candidates.find((n) => subPath(n) === subPath(from)) ??
    candidates[0]
  )
}
