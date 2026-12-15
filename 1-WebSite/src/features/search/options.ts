/**
 * MiniSearch configuration shared by the build script (index) and the SPA (query).
 *
 * Both sides must tokenize identically, otherwise CJK queries silently miss.
 * Pure module with type-only imports — compiled under both tsconfig.app and tsconfig.node,
 * and executed by Node's type stripping in `scripts/build-content.ts`.
 */
import type { Options, SearchOptions } from 'minisearch'

/** One indexed note. */
export interface SearchDoc {
  id: string
  title: string
  description: string
  tags: string
  /** h2 / h3 heading texts. */
  headings: string
  /** Plain body text. */
  text: string
  /** Site path (stored for navigation). */
  path: string
  /** `大分類 / 中分類` label (stored for display). */
  crumb: string
}

/** Fields returned with each search hit. */
export interface SearchHitFields {
  title: string
  description: string
  path: string
  crumb: string
}

// Han, Hiragana, Katakana, Hangul. Han covers both Traditional and Simplified.
const CJK = String.raw`\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}`
// `\p{L}` also covers Han, so the non-CJK branch must exclude CJK explicitly or `llm生成` stays one token.
const TOKEN_RE = new RegExp(String.raw`[${CJK}]+|(?:(?![${CJK}])[\p{L}\p{N}_])+`, 'gu')
const CJK_RUN_RE = new RegExp(String.raw`^[${CJK}]`, 'u')

/**
 * Split text into search terms.
 *
 * CJK has no word boundaries, so CJK runs become overlapping bigrams
 * (`提示工程` → `提示 示工 工程`); a lone CJK char stays a unigram.
 * Other scripts split on non-letter/digit characters and are lowercased.
 * Bigrams keep the index small yet let any ≥2-char CJK query match exactly;
 * single-char queries still work through prefix search on the bigrams.
 *
 * Args:
 *   text: Raw text (document field or user query).
 *
 * Returns:
 *   Terms in input order (duplicates kept; MiniSearch counts term frequency).
 */
export function tokenize(text: string): string[] {
  const terms: string[] = []
  for (const [run] of text.normalize('NFKC').matchAll(TOKEN_RE)) {
    if (!CJK_RUN_RE.test(run)) {
      terms.push(run.toLowerCase())
      continue
    }
    const chars = [...run]
    if (chars.length === 1) {
      terms.push(run)
      continue
    }
    for (let i = 0; i < chars.length - 1; i++) terms.push(`${chars[i]}${chars[i + 1]}`)
  }
  return terms
}

const LATIN_FUZZY_MIN = 4

export const SEARCH_OPTIONS = {
  idField: 'id',
  fields: ['title', 'tags', 'headings', 'description', 'text'],
  storeFields: ['title', 'description', 'path', 'crumb'],
  tokenize,
  // tokenize() already lowercases / normalizes; the default processTerm would lowercase again.
  processTerm: (term: string) => term,
  searchOptions: {
    boost: { title: 4, tags: 3, headings: 2, description: 1.5 },
    // Every query term must hit; with bigrams, OR would flood results with notes sharing one char pair.
    combineWith: 'AND',
    // Prefix lets partial words (`promp`) and single CJK chars (`向` → `向量`) match.
    prefix: true,
    // Typo tolerance only for longer Latin words; fuzzy CJK bigrams would match unrelated chars.
    fuzzy: (term: string) => (!CJK_RUN_RE.test(term) && term.length >= LATIN_FUZZY_MIN ? 0.2 : false),
  },
} satisfies Options<SearchDoc> & { searchOptions: SearchOptions }
