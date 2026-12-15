/** Convert VS Code chat messages and tools to OpenAI Chat Completions. */

export interface OpenAITextPart {
  type: 'text'
  text: string
}

export interface OpenAIImagePart {
  type: 'image_url'
  image_url: { url: string }
}

export type OpenAIContentPart = OpenAITextPart | OpenAIImagePart

export interface OpenAIToolCall {
  id: string
  type: 'function'
  function: { name: string; arguments: string }
}

export interface OpenAIChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string | OpenAIContentPart[] | null
  tool_calls?: OpenAIToolCall[]
  tool_call_id?: string
}

export interface OpenAIToolDefinition {
  type: 'function'
  function: {
    name: string
    description: string
    parameters: Record<string, unknown>
  }
}

export interface OpenAIChatRequest {
  model: string
  messages: OpenAIChatMessage[]
  stream: true
  tools?: OpenAIToolDefinition[]
  tool_choice?: 'required' | 'auto'
}

export interface ChatRequestMessageLike {
  role: number | string
  content?: unknown
  name?: string
}

export interface ChatToolLike {
  name: string
  description?: string
  inputSchema?: unknown
}

export interface BuildChatRequestInput {
  model: string
  messages: readonly ChatRequestMessageLike[]
  tools?: readonly ChatToolLike[]
  toolMode?: number | string
}

function recordOf(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

function isToolCallPart(value: Record<string, unknown>): value is { callId: string; name: string; input?: unknown } {
  return typeof value.callId === 'string' && typeof value.name === 'string' && 'input' in value
}

function isToolResultPart(value: Record<string, unknown>): value is { callId: string; content?: unknown } {
  return typeof value.callId === 'string' && 'content' in value && typeof value.name !== 'string'
}

function isDataPart(value: Record<string, unknown>): value is { mimeType: string; data?: unknown } {
  return typeof value.mimeType === 'string' && 'data' in value
}

function contentParts(content: unknown): unknown[] {
  if (typeof content === 'string') return [content]
  return Array.isArray(content) ? content : []
}

function textOfPart(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  const record = recordOf(value)
  if (!record) return undefined
  if (typeof record.value === 'string') return record.value
  if (typeof record.text === 'string') return record.text
  return undefined
}

export function mapRole(role: number | string): 'system' | 'user' | 'assistant' {
  if (role === 2 || role === 'assistant') return 'assistant'
  if (role === 3 || role === 'system') return 'system'
  return 'user'
}

function base64Of(data: unknown): string | undefined {
  if (typeof data === 'string') {
    if (data.startsWith('data:')) return data.slice(data.indexOf(',') + 1)
    return data
  }
  if (data instanceof Uint8Array) return Buffer.from(data).toString('base64')
  if (data instanceof ArrayBuffer) return Buffer.from(new Uint8Array(data)).toString('base64')
  if (Array.isArray(data) && data.every(item => typeof item === 'number')) {
    return Buffer.from(data as number[]).toString('base64')
  }
  return undefined
}

function imageUrlOf(part: unknown): string | undefined {
  const record = recordOf(part)
  if (!record || !isDataPart(record)) return undefined
  const mime = record.mimeType.trim().toLowerCase()
  if (!mime.startsWith('image/')) return undefined
  if (typeof record.data === 'string' && record.data.startsWith('data:')) return record.data
  const base64 = base64Of(record.data)
  return base64 ? `data:${mime};base64,${base64}` : undefined
}

export function toolResultText(content: unknown): string {
  if (typeof content === 'string') return content
  const parts = Array.isArray(content) ? content : [content]
  const texts: string[] = []
  for (const part of parts) {
    const text = textOfPart(part)
    if (text !== undefined) texts.push(text)
  }
  return texts.join('\n')
}

function serializeToolInput(input: unknown): string {
  if (typeof input === 'string') return input.trim() ? input : '{}'
  if (input === undefined) return '{}'
  try {
    return JSON.stringify(input) ?? '{}'
  } catch {
    return '{}'
  }
}

export function convertMessages(messages: readonly ChatRequestMessageLike[]): OpenAIChatMessage[] {
  const out: OpenAIChatMessage[] = []
  for (const message of messages) {
    const role = mapRole(message.role)
    const parts = contentParts(message.content)

    if (role === 'system') {
      const texts: string[] = []
      for (const part of parts) {
        const text = textOfPart(part)
        if (text !== undefined && text.length > 0) texts.push(text)
      }
      if (texts.length > 0) out.push({ role: 'system', content: texts.join('\n') })
      continue
    }

    if (role === 'assistant') {
      const texts: string[] = []
      const toolCalls: OpenAIToolCall[] = []
      for (const part of parts) {
        const record = recordOf(part)
        if (record && isToolCallPart(record)) {
          toolCalls.push({
            id: record.callId,
            type: 'function',
            function: { name: record.name, arguments: serializeToolInput(record.input) },
          })
          continue
        }
        const text = textOfPart(part)
        if (text !== undefined && text.length > 0) texts.push(text)
      }
      const content = texts.join('\n')
      if (!content && toolCalls.length === 0) continue
      const converted: OpenAIChatMessage = {
        role: 'assistant',
        content: content.length > 0 ? content : null,
      }
      if (toolCalls.length > 0) converted.tool_calls = toolCalls
      out.push(converted)
      continue
    }

    const toolMessages: OpenAIChatMessage[] = []
    const collected: OpenAIContentPart[] = []
    const addText = (text: string): void => {
      const last = collected[collected.length - 1]
      if (last && last.type === 'text') {
        last.text = last.text ? `${last.text}\n${text}` : text
      } else {
        collected.push({ type: 'text', text })
      }
    }
    for (const part of parts) {
      const record = recordOf(part)
      if (record && isToolResultPart(record)) {
        toolMessages.push({ role: 'tool', tool_call_id: record.callId, content: toolResultText(record.content) })
        continue
      }
      const imageUrl = imageUrlOf(part)
      if (imageUrl) {
        collected.push({ type: 'image_url', image_url: { url: imageUrl } })
        continue
      }
      const text = textOfPart(part)
      if (text !== undefined && text.length > 0) addText(text)
    }
    out.push(...toolMessages)
    if (collected.length === 0) continue
    if (collected.every((part): part is OpenAITextPart => part.type === 'text')) {
      out.push({ role: 'user', content: collected.map(part => part.text).join('\n') })
    } else {
      out.push({ role: 'user', content: collected })
    }
  }
  return out
}

export function convertTools(
  tools: readonly ChatToolLike[] | undefined,
  toolMode: number | string | undefined,
): { tools?: OpenAIToolDefinition[]; tool_choice?: 'required' } {
  if (!tools || tools.length === 0) return {}
  const definitions: OpenAIToolDefinition[] = []
  for (const tool of tools) {
    if (typeof tool.name !== 'string' || !tool.name.trim()) continue
    const schema = recordOf(tool.inputSchema)
    definitions.push({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description ?? '',
        parameters: schema ?? { type: 'object', properties: {} },
      },
    })
  }
  if (definitions.length === 0) return {}
  const result: { tools: OpenAIToolDefinition[]; tool_choice?: 'required' } = { tools: definitions }
  if (toolMode === 2 || (typeof toolMode === 'string' && toolMode.toLowerCase() === 'required')) {
    result.tool_choice = 'required'
  }
  return result
}

export function buildChatRequest(input: BuildChatRequestInput): OpenAIChatRequest {
  const request: OpenAIChatRequest = {
    model: input.model,
    messages: convertMessages(input.messages),
    stream: true,
  }
  const converted = convertTools(input.tools, input.toolMode)
  if (converted.tools) request.tools = converted.tools
  if (converted.tool_choice) request.tool_choice = converted.tool_choice
  return request
}
