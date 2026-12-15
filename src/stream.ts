/** OpenAI Chat Completions SSE parsing and streaming state. */

export interface ToolCallDelta {
  index: number
  id?: string
  name?: string
  arguments?: string
}

export interface ChatDelta {
  text: string
  reasoning: string
  toolCalls: ToolCallDelta[]
  finishReason?: string
  usage?: unknown
  done?: boolean
  error?: string
}

export interface ToolCall {
  id: string
  name: string
  input: Record<string, unknown>
}

export interface StreamResult {
  toolCalls: ToolCall[]
  finishReason?: string
  usage?: unknown
}

export interface ParsedChatResponse {
  text: string
  toolCalls: ToolCall[]
  finishReason?: string
  usage?: unknown
  error?: string
}

export interface SseDecoder {
  push(chunk: string): string[]
  flush(): string[]
}

function recordOf(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

function errorText(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim()
  const record = recordOf(value)
  if (!record) return undefined
  for (const key of ['message', 'error', 'detail']) {
    const field = record[key]
    if (typeof field === 'string' && field.trim()) return field.trim()
  }
  return undefined
}

function contentText(value: unknown): string {
  if (typeof value === 'string') return value
  if (!Array.isArray(value)) return ''
  const texts: string[] = []
  for (const part of value) {
    if (typeof part === 'string') {
      texts.push(part)
      continue
    }
    const record = recordOf(part)
    if (record && typeof record.text === 'string') texts.push(record.text)
  }
  return texts.join('')
}

/** Incremental SSE parser: returns the data payload of each completed event. */
export function createSseDecoder(): SseDecoder {
  let buffer = ''
  let dataLines: string[] = []
  const dispatch = (out: string[]): void => {
    if (dataLines.length === 0) return
    out.push(dataLines.join('\n'))
    dataLines = []
  }
  const processLine = (rawLine: string, out: string[]): void => {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
    if (line === '') {
      dispatch(out)
      return
    }
    if (line.startsWith(':')) return
    const colon = line.indexOf(':')
    const field = colon === -1 ? line : line.slice(0, colon)
    let value = colon === -1 ? '' : line.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    if (field === 'data') dataLines.push(value)
  }
  return {
    push(chunk: string): string[] {
      const out: string[] = []
      buffer += chunk
      let newline = buffer.indexOf('\n')
      while (newline !== -1) {
        const line = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 1)
        processLine(line, out)
        newline = buffer.indexOf('\n')
      }
      return out
    },
    flush(): string[] {
      const out: string[] = []
      if (buffer.length > 0) {
        const line = buffer
        buffer = ''
        processLine(line, out)
      }
      dispatch(out)
      return out
    },
  }
}

export function parseChatCompletionChunk(payload: string): ChatDelta {
  const empty: ChatDelta = { text: '', reasoning: '', toolCalls: [] }
  const trimmed = payload.trim()
  if (!trimmed) return empty
  if (trimmed === '[DONE]') return { ...empty, done: true }
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    return empty
  }
  const record = recordOf(parsed)
  if (!record) return empty
  if (record.error !== undefined) {
    const message = errorText(record.error) ?? (typeof record.error === 'string' ? record.error : 'GoofToken 网关返回了错误。')
    return { ...empty, error: message }
  }
  const choices = Array.isArray(record.choices) ? record.choices : []
  const first = recordOf(choices[0])
  const delta = recordOf(first?.delta) ?? recordOf(first?.message) ?? {}
  const reasoningSource = delta.reasoning_content ?? delta.reasoning
  const reasoning = typeof reasoningSource === 'string' ? reasoningSource : ''

  const toolCalls: ToolCallDelta[] = []
  if (Array.isArray(delta.tool_calls)) {
    delta.tool_calls.forEach((raw, position) => {
      const item = recordOf(raw)
      if (!item) return
      const fn = recordOf(item.function)
      const index = typeof item.index === 'number' && Number.isFinite(item.index) ? item.index : position
      const toolCall: ToolCallDelta = { index }
      if (typeof item.id === 'string' && item.id) toolCall.id = item.id
      if (fn && typeof fn.name === 'string' && fn.name) toolCall.name = fn.name
      if (fn && typeof fn.arguments === 'string') toolCall.arguments = fn.arguments
      toolCalls.push(toolCall)
    })
  }

  const result: ChatDelta = {
    text: contentText(delta.content),
    reasoning,
    toolCalls,
  }
  const finishReason = typeof first?.finish_reason === 'string' && first.finish_reason ? first.finish_reason : undefined
  if (finishReason) result.finishReason = finishReason
  if (record.usage !== undefined && record.usage !== null) result.usage = record.usage
  return result
}

export function parseToolArguments(raw: string): Record<string, unknown> {
  const trimmed = raw.trim()
  if (!trimmed) return {}
  try {
    const parsed: unknown = JSON.parse(trimmed)
    const record = recordOf(parsed)
    if (record) return record
    return { value: parsed }
  } catch {
    return { raw }
  }
}

export class ToolCallAccumulator {
  private readonly calls = new Map<number, { id?: string; name: string; arguments: string }>()

  add(deltas: readonly ToolCallDelta[]): void {
    for (const delta of deltas) {
      const current = this.calls.get(delta.index) ?? { name: '', arguments: '' }
      if (delta.id) current.id = delta.id
      if (delta.name) current.name += delta.name
      if (delta.arguments) current.arguments += delta.arguments
      this.calls.set(delta.index, current)
    }
  }

  finish(): ToolCall[] {
    return [...this.calls.entries()]
      .sort(([a], [b]) => a - b)
      .filter(([, call]) => call.name.trim().length > 0)
      .map(([index, call]) => ({
        id: call.id || `call_${index}`,
        name: call.name.trim(),
        input: parseToolArguments(call.arguments),
      }))
  }
}

export class ChatCompletionStream {
  private readonly decoder = createSseDecoder()
  private readonly accumulator = new ToolCallAccumulator()
  private done = false
  private failure: string | undefined
  private finishReason: string | undefined
  private usage: unknown

  constructor(private readonly onText: (text: string) => void = () => undefined) {}

  get isDone(): boolean {
    return this.done
  }

  get error(): string | undefined {
    return this.failure
  }

  push(chunk: string): void {
    for (const data of this.decoder.push(chunk)) this.consume(data)
  }

  end(): void {
    for (const data of this.decoder.flush()) this.consume(data)
  }

  private consume(data: string): void {
    if (this.done) return
    const delta = parseChatCompletionChunk(data)
    if (delta.done) {
      this.done = true
      return
    }
    if (delta.error) {
      this.failure = delta.error
      this.done = true
      return
    }
    if (delta.text) this.onText(delta.text)
    if (delta.toolCalls.length > 0) this.accumulator.add(delta.toolCalls)
    if (delta.finishReason) this.finishReason = delta.finishReason
    if (delta.usage !== undefined && delta.usage !== null) this.usage = delta.usage
  }

  get result(): StreamResult {
    const result: StreamResult = { toolCalls: this.accumulator.finish() }
    if (this.finishReason) result.finishReason = this.finishReason
    if (this.usage !== undefined) result.usage = this.usage
    return result
  }
}

export function parseChatCompletionResponse(payload: string): ParsedChatResponse {
  let parsed: unknown
  try {
    parsed = JSON.parse(payload)
  } catch {
    return { text: '', toolCalls: [], error: 'GoofToken 网关返回了无法解析的响应。' }
  }
  const record = recordOf(parsed)
  if (!record) return { text: '', toolCalls: [], error: 'GoofToken 网关返回了无法识别的响应。' }
  if (record.error !== undefined) {
    return { text: '', toolCalls: [], error: errorText(record.error) ?? 'GoofToken 网关返回了错误。' }
  }
  const choices = Array.isArray(record.choices) ? record.choices : []
  const first = recordOf(choices[0])
  const message = recordOf(first?.message) ?? {}
  const toolCalls: ToolCall[] = []
  if (Array.isArray(message.tool_calls)) {
    message.tool_calls.forEach((raw, index) => {
      const item = recordOf(raw)
      if (!item) return
      const fn = recordOf(item.function)
      const name = fn && typeof fn.name === 'string' ? fn.name : ''
      if (!name) return
      const id = typeof item.id === 'string' && item.id ? item.id : `call_${index}`
      const args = fn && typeof fn.arguments === 'string' ? fn.arguments : ''
      toolCalls.push({ id, name, input: parseToolArguments(args) })
    })
  }
  const result: ParsedChatResponse = { text: contentText(message.content), toolCalls }
  const finishReason = typeof first?.finish_reason === 'string' && first.finish_reason ? first.finish_reason : undefined
  if (finishReason) result.finishReason = finishReason
  if (record.usage !== undefined && record.usage !== null) result.usage = record.usage
  return result
}
