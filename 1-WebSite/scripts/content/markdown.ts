import rehypeShiki from '@shikijs/rehype'
import GithubSlugger from 'github-slugger'
import type { Element, ElementContent, Root as HastRoot } from 'hast'
import type { Blockquote, Link, Paragraph, PhrasingContent, Root as MdRoot, Text } from 'mdast'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { SKIP, visit } from 'unist-util-visit'
import type { NoteMeta, TocItem } from '../../src/content/types.ts'
import type { AssetResolver, NoteResolver } from './links.ts'

export interface RenderContext {
  note: NoteMeta
  notes: NoteResolver
  assets: AssetResolver
}

export interface RenderOutput {
  html: string
  toc: TocItem[]
  /** Ids of notes linked from this note, in first-seen order, deduplicated. */
  linkIds: string[]
  /** Plain text of the rendered body (for the search index). */
  text: string
  warnings: string[]
}

// [[target#heading|alias]] / ![[embed|size]]; target may be empty for same-note heading links.
const WIKILINK_RE = /(!?)\[\[([^[\]|#^]*)(?:#([^[\]|]*))?(?:\|([^[\]]*))?\]\]/g
const CALLOUT_RE = /^\[!([\w-]+)\]([+-])?[ \t]*([^\n]*)\n?/
const SCHEME_RE = /^[a-z][a-z\d+.-]*:/i

/**
 * Render a note body (frontmatter already stripped) to HTML.
 *
 * Raw HTML inside markdown is dropped (remark-rehype default), so author
 * content cannot inject scripts; everything else is produced by trusted plugins.
 *
 * Args:
 *   body: Markdown body.
 *   ctx: Note being rendered plus link / asset resolvers.
 *
 * Returns:
 *   HTML, h2/h3 TOC, outgoing note ids and non-fatal warnings.
 */
export async function renderMarkdown(body: string, ctx: RenderContext): Promise<RenderOutput> {
  const out: RenderOutput = { html: '', toc: [], linkIds: [], text: '', warnings: [] }

  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkObsidian, ctx, out)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeCollectToc, out.toc)
    // Before Shiki, so code blocks are still plain text nodes.
    .use(rehypeCollectText, out)
    .use(rehypeShiki, {
      themes: { light: 'github-light', dark: 'github-dark' },
      // Emit only CSS variables; index.css picks light/dark by the `.dark` class.
      defaultColor: false,
      // Load grammars on demand instead of all ~200 bundled ones.
      langs: [],
      lazy: true,
      defaultLanguage: 'text',
      fallbackLanguage: 'text',
    })
    .use(rehypeStringify)
    .process(body)

  out.html = String(file)
  return out
}

function remarkObsidian(ctx: RenderContext, out: RenderOutput) {
  const linked = new Set<string>()
  const addLink = (n: NoteMeta) => {
    if (n.id !== ctx.note.id && !linked.has(n.id)) {
      linked.add(n.id)
      out.linkIds.push(n.id)
    }
  }

  return (tree: MdRoot) => {
    // The page header already shows the title; a leading `# Title` would duplicate it.
    if (tree.children[0]?.type === 'heading' && tree.children[0].depth === 1) tree.children.shift()

    visit(tree, 'blockquote', (node) => {
      transformCallout(node)
    })

    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index === undefined || !node.value.includes('[[')) return
      const replaced = expandWikilinks(node, ctx, out, addLink)
      if (!replaced) return
      parent.children.splice(index, 1, ...replaced)
      return [SKIP, index + replaced.length]
    })

    visit(tree, 'link', (node, index, parent) => {
      const broken = rewriteRelativeLink(node, ctx, out, addLink)
      if (broken && parent && index !== undefined) parent.children.splice(index, 1, broken)
    })

    visit(tree, 'image', (node) => {
      if (SCHEME_RE.test(node.url) || node.url.startsWith('/')) return
      const url = ctx.assets.resolve(node.url, ctx.note)
      if (url) node.url = url
      else out.warnings.push(`image not found: ${node.url}`)
    })
  }
}

function expandWikilinks(
  node: Text,
  ctx: RenderContext,
  out: RenderOutput,
  addLink: (n: NoteMeta) => void,
): PhrasingContent[] | undefined {
  const parts: PhrasingContent[] = []
  let last = 0
  for (const m of node.value.matchAll(WIKILINK_RE)) {
    const [raw, bang = '', target = '', heading, alias] = m
    if (m.index > last) parts.push({ type: 'text', value: node.value.slice(last, m.index) })
    last = m.index + raw.length

    const label = alias?.trim() || (target.trim() ? target.trim() : (heading?.trim() ?? ''))
    const hash = heading?.trim() ? `#${new GithubSlugger().slug(heading.trim())}` : ''

    if (bang) {
      const url = ctx.assets.resolve(target, ctx.note)
      if (url) {
        const width = alias && /^\d+$/.test(alias.trim()) ? alias.trim() : undefined
        parts.push({
          type: 'image',
          url,
          alt: width ? target.trim() : label,
          data: width ? { hProperties: { width } } : undefined,
        })
        continue
      }
      // Note transclusion is out of scope; degrade to a normal wikilink below.
    }

    if (!target.trim()) {
      parts.push(wikiLink(hash, label))
      continue
    }
    const resolved = ctx.notes.byName(target, ctx.note)
    if (resolved) {
      addLink(resolved)
      parts.push(wikiLink(encodeURI(resolved.path) + hash, alias?.trim() || resolved.title))
    } else {
      out.warnings.push(`unresolved link: ${raw}`)
      parts.push(brokenLink(label))
    }
  }
  if (last === 0) return undefined
  if (last < node.value.length) parts.push({ type: 'text', value: node.value.slice(last) })
  return parts
}

function rewriteRelativeLink(
  node: Link,
  ctx: RenderContext,
  out: RenderOutput,
  addLink: (n: NoteMeta) => void,
): PhrasingContent | undefined {
  if (SCHEME_RE.test(node.url)) {
    node.data = { ...node.data, hProperties: { target: '_blank', rel: ['noopener', 'noreferrer'] } }
    return undefined
  }
  const [rawPath = '', hash] = node.url.split('#', 2)
  if (!/\.md$/i.test(rawPath) || rawPath.startsWith('/')) return undefined

  const noteDir = ctx.note.source.slice(0, ctx.note.source.lastIndexOf('/'))
  const vaultPath = joinPosix(noteDir, safeDecodeUri(rawPath))
  const resolved = vaultPath && ctx.notes.byPath(vaultPath)
  if (!resolved) {
    out.warnings.push(`unresolved link: ${node.url}`)
    return {
      type: 'emphasis',
      children: node.children,
      data: { hName: 'span', hProperties: { className: ['wikilink-broken'], title: '找不到此筆記' } },
    }
  }
  addLink(resolved)
  node.url = encodeURI(resolved.path) + (hash ? `#${hash}` : '')
  node.data = { ...node.data, hProperties: { className: ['wikilink'] } }
  return undefined
}

/**
 * Turn `> [!type] Title` blockquotes into Obsidian-style callout containers.
 *
 * Output: `div.callout[data-callout]` > `div.callout-title` + `div.callout-content`.
 */
function transformCallout(node: Blockquote): void {
  const first = node.children[0]
  if (first?.type !== 'paragraph') return
  const head = first.children[0]
  if (head?.type !== 'text') return
  const m = CALLOUT_RE.exec(head.value)
  if (!m) return

  const type = (m[1] ?? 'note').toLowerCase()
  const title = m[3]?.trim() || type.charAt(0).toUpperCase() + type.slice(1)

  head.value = head.value.slice(m[0].length)
  if (!head.value) first.children.shift()
  // Drop the soft line break left behind when the title line ended with inline formatting.
  if (first.children[0]?.type === 'break') first.children.shift()
  const body = first.children.length > 0 ? node.children : node.children.slice(1)

  const titleNode: Paragraph = {
    type: 'paragraph',
    children: [{ type: 'text', value: title }],
    data: { hName: 'div', hProperties: { className: ['callout-title'] } },
  }
  const content: Blockquote = {
    type: 'blockquote',
    children: body,
    data: { hName: 'div', hProperties: { className: ['callout-content'] } },
  }
  node.children = body.length > 0 ? [titleNode, content] : [titleNode]
  node.data = { ...node.data, hName: 'div', hProperties: { className: ['callout'], dataCallout: type } }
}

function rehypeCollectToc(toc: TocItem[]) {
  return (tree: HastRoot) => {
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'h2' && node.tagName !== 'h3') return
      const id = node.properties.id
      if (typeof id !== 'string') return
      toc.push({ depth: node.tagName === 'h2' ? 2 : 3, id, text: textOf(node).trim() })
      return SKIP
    })
  }
}

// Elements whose text must not run into the next block; inline elements join without a gap
// so `**提示**工程` still yields the `示工` bigram.
const BLOCK_TAGS = new Set([
  'p', 'div', 'pre', 'blockquote', 'li', 'ul', 'ol', 'table', 'tr', 'td', 'th',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'br', 'hr',
])

function rehypeCollectText(out: RenderOutput) {
  return (tree: HastRoot) => {
    const parts: string[] = []
    const walk = (node: ElementContent) => {
      if (node.type === 'text') parts.push(node.value)
      else if (node.type === 'element') {
        const block = BLOCK_TAGS.has(node.tagName)
        if (block) parts.push('\n')
        node.children.forEach(walk)
        if (block) parts.push('\n')
      }
    }
    for (const child of tree.children) if (child.type === 'element' || child.type === 'text') walk(child)
    out.text = parts.join('').replace(/\s+/g, ' ').trim()
  }
}

function textOf(node: Element | ElementContent): string {
  if (node.type === 'text') return node.value
  if (node.type === 'element') return node.children.map(textOf).join('')
  return ''
}

function wikiLink(url: string, label: string): Link {
  return {
    type: 'link',
    url,
    children: [{ type: 'text', value: label }],
    data: { hProperties: { className: ['wikilink'] } },
  }
}

function brokenLink(label: string): PhrasingContent {
  // Rendered as a non-navigable span; `title` explains why it is grey.
  return {
    type: 'emphasis',
    children: [{ type: 'text', value: label }],
    data: { hName: 'span', hProperties: { className: ['wikilink-broken'], title: '找不到此筆記' } },
  }
}

function joinPosix(dir: string, rel: string): string | undefined {
  const parts = dir ? dir.split('/') : []
  for (const seg of rel.replace(/\\/g, '/').split('/')) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      // Escaping the vault root is never a valid note link.
      if (parts.length === 0) return undefined
      parts.pop()
    } else parts.push(seg)
  }
  return parts.join('/')
}

function safeDecodeUri(s: string): string {
  try {
    return decodeURI(s)
  } catch (err) {
    if (err instanceof URIError) return s
    throw err
  }
}
