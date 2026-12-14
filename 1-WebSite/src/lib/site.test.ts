import { describe, expect, it } from 'vitest'
import { pageTitle, SITE_NAME } from './site'

describe('pageTitle', () => {
  it('returns bare site name when no page title', () => {
    expect(pageTitle()).toBe(SITE_NAME)
    expect(pageTitle('   ')).toBe(SITE_NAME)
  })

  it('appends site name to page title', () => {
    expect(pageTitle(' RAG ')).toBe(`RAG | ${SITE_NAME}`)
  })
})
