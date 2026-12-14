import { Fragment } from 'react'
import { Link } from 'react-router'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

export interface Crumb {
  label: string
  /** Omit for the current page (last crumb). */
  to?: string
}

/**
 * Breadcrumb trail starting from the home page.
 *
 * Args:
 *   items: Crumbs after "首頁"; the last one is rendered as the current page.
 *
 * Returns:
 *   The breadcrumb navigation.
 */
export function PageBreadcrumb({ items }: { items: Crumb[] }) {
  const crumbs: Crumb[] = [{ label: '首頁', to: '/' }, ...items]
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((c, i) => (
          <Fragment key={`${i}-${c.label}`}>
            {i > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {c.to ? (
                <BreadcrumbLink render={<Link to={c.to} />}>{c.label}</BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{c.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
