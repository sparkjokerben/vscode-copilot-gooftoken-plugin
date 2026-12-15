import { describe, expect, it } from 'vitest'

import { estimateInputTokens, estimateMessageTokens, estimateTextTokens } from '../src/tokens.js'

describe('CJK-aware token estimate', () => {
  it('returns zero for empty text', () => {
    expect(estimateTextTokens('')).toBe(0)
  })

  it('estimates CJK characters as roughly one token each', () => {
    expect(estimateTextTokens('你好世界')).toBe(4)
    expect(estimateTextTokens('こんにちは')).toBe(5)
    expect(estimateTextTokens('안녕하세요')).toBe(5)
  })

  it('estimates ASCII as roughly four characters per token', () => {
    expect(estimateTextTokens('hello world')).toBe(3)
    expect(estimateTextTokens('abcdefgh')).toBe(2)
  })

  it('handles mixed CJK and ASCII text', () => {
    // 2 CJK + 6 ASCII chars (space + hello) → ceil(2 + 1.5) = 4
    expect(estimateTextTokens('你好 hello')).toBe(4)
  })

  it('adds message framing overhead and counts tool parts', () => {
    expect(estimateMessageTokens({ role: 1, content: [{ value: '你好' }] })).toBe(6)
    expect(estimateMessageTokens({ role: 1, content: 'hello world' })).toBe(7)
    const toolCall = estimateMessageTokens({
      role: 2,
      content: [{ callId: 'c1', name: 'gooftoken_web_search', input: { query: '你好' } }],
    })
    // 4 + estimate of name + JSON input, at least the name length
    expect(toolCall).toBeGreaterThan(4)
    const toolResult = estimateMessageTokens({
      role: 1,
      content: [{ callId: 'c1', content: [{ value: '结果文本' }] }],
    })
    expect(toolResult).toBe(8)
  })

  it('dispatches strings and message-like objects', () => {
    expect(estimateInputTokens('你好')).toBe(2)
    expect(estimateInputTokens({ role: 1, content: [{ value: 'hello' }] })).toBe(6)
    expect(estimateMessageTokens({ role: 1, content: [] })).toBe(4)
  })
})
