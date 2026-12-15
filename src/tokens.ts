/** CJK-aware token estimate for provideTokenCount without extra network calls. */

export interface TokenMessageLike {
  role?: number | string
  content?: unknown
  name?: string
}

function isCjkCodePoint(code: number): boolean {
  return (
    (code >= 0x2e80 && code <= 0x2eff) ||
    (code >= 0x3000 && code <= 0x303f) ||
    (code >= 0x3040 && code <= 0x30ff) ||
    (code >= 0x3400 && code <= 0x4dbf) ||
    (code >= 0x4e00 && code <= 0x9fff) ||
    (code >= 0xac00 && code <= 0xd7af) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xff00 && code <= 0xffef) ||
    (code >= 0x20000 && code <= 0x2ebef)
  )
}

export function estimateTextTokens(text: string): number {
  if (!text) return 0
  let cjk = 0
  let other = 0
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    if (isCjkCodePoint(code)) cjk += 1
    else other += 1
  }
  return Math.max(1, Math.ceil(cjk + other / 4))
}

function textFromPart(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value !== 'object' || value === null) return ''
  const record = value as Record<string, unknown>
  if (typeof record.value === 'string') return record.value
  if (typeof record.text === 'string') return record.text
  if (typeof record.callId === 'string' && typeof record.name === 'string') {
    try {
      return `${record.name}${JSON.stringify(record.input ?? {})}`
    } catch {
      return ''
    }
  }
  if (typeof record.callId === 'string' && Array.isArray(record.content)) {
    return record.content.map(textFromPart).filter(Boolean).join('\n')
  }
  return ''
}

export function estimateMessageTokens(message: TokenMessageLike): number {
  const parts = Array.isArray(message.content)
    ? message.content
    : typeof message.content === 'string'
      ? [message.content]
      : []
  const text = parts.map(textFromPart).filter(Boolean).join('\n')
  return 4 + estimateTextTokens(text)
}

export function estimateInputTokens(input: string | TokenMessageLike): number {
  return typeof input === 'string' ? estimateTextTokens(input) : estimateMessageTokens(input)
}
