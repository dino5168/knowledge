import parse, { type DOMNode, domToReact, Element, type HTMLReactParserOptions } from 'html-react-parser'
import { useMemo } from 'react'
import { Link } from 'react-router'

// Site-internal page links; `/content/*` are static files and must stay plain anchors.
function isInternalPage(href: string | undefined): href is string {
  return !!href && href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/content/')
}

const options: HTMLReactParserOptions = {
  replace(node) {
    if (!(node instanceof Element) || node.name !== 'a') return undefined
    const href = node.attribs.href
    if (!isInternalPage(href)) return undefined
    // Client-side navigation keeps the manifest and scroll state instead of reloading the app.
    return (
      <Link to={href} className={node.attribs.class}>
        {domToReact(node.children as DOMNode[], options)}
      </Link>
    )
  },
}

/**
 * Render build-time HTML of a note, upgrading internal links to router links.
 *
 * The HTML is produced by our own build pipeline from markdown with raw HTML
 * stripped, so it is trusted output rather than user input.
 *
 * Args:
 *   html: Pre-rendered note HTML.
 *
 * Returns:
 *   The note body inside a `prose` container.
 */
export function NoteHtml({ html }: { html: string }) {
  const content = useMemo(() => parse(html, options), [html])
  return <div className="prose max-w-none">{content}</div>
}
