import { describe, expect, it } from 'vitest'
import { tokenize } from './options'

describe('tokenize', () => {
  it('splits CJK runs into bigrams', () => {
    expect(tokenize('提示工程')).toEqual(['提示', '示工', '工程'])
  })

  it('keeps a lone CJK char as a unigram', () => {
    expect(tokenize('向')).toEqual(['向'])
  })

  it('lowercases Latin words and splits mixed text', () => {
    expect(tokenize('RAG 檢索增強, Prompt_v2!')).toEqual(['rag', '檢索', '索增', '增強', 'prompt_v2'])
  })

  it('separates CJK from adjacent Latin without spaces', () => {
    expect(tokenize('用LLM生成')).toEqual(['用', 'llm', '生成'])
  })

  it('normalizes full-width characters', () => {
    expect(tokenize('ＧＰＴ４')).toEqual(['gpt4'])
  })

  it('returns no terms for punctuation only', () => {
    expect(tokenize('，。！ - ')).toEqual([])
  })
})
