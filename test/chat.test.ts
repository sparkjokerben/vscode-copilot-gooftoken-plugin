import { describe, expect, it } from 'vitest'

import {
  buildChatRequest,
  convertMessages,
  convertTools,
  mapRole,
  toolResultText,
} from '../src/chat.js'

describe('mapRole', () => {
  it('maps numeric and string roles, including VS Code system role 3', () => {
    expect(mapRole(1)).toBe('user')
    expect(mapRole(2)).toBe('assistant')
    expect(mapRole(3)).toBe('system')
    expect(mapRole('system')).toBe('system')
    expect(mapRole(99)).toBe('user')
  })
})

describe('convertMessages', () => {
  it('converts text, system, assistant tool calls and tool results', () => {
    const messages = convertMessages([
      { role: 3, content: [{ value: 'You are helpful.' }, { value: 'Be brief.' }] },
      { role: 1, content: [{ value: 'hi' }] },
      {
        role: 2,
        content: [
          { value: 'Let me check.' },
          { callId: 'call_1', name: 'gooftoken_web_search', input: { query: 'go 1.23' } },
        ],
      },
      {
        role: 1,
        content: [
          {
            callId: 'call_1',
            content: [{ value: 'result text' }, { value: 'second line' }],
          },
        ],
      },
    ])

    expect(messages).toEqual([
      { role: 'system', content: 'You are helpful.\nBe brief.' },
      { role: 'user', content: 'hi' },
      {
        role: 'assistant',
        content: 'Let me check.',
        tool_calls: [
          {
            id: 'call_1',
            type: 'function',
            function: { name: 'gooftoken_web_search', arguments: '{"query":"go 1.23"}' },
          },
        ],
      },
      { role: 'tool', tool_call_id: 'call_1', content: 'result text\nsecond line' },
    ])
  })

  it('emits assistant tool calls with null content and drops empty messages', () => {
    const messages = convertMessages([
      { role: 2, content: [{ callId: 'call_2', name: 'read_file', input: {} }] },
      { role: 1, content: [] },
      { role: 1, content: [{ value: '' }] },
      { role: 2, content: [{ value: '' }] },
    ])
    expect(messages).toEqual([
      {
        role: 'assistant',
        content: null,
        tool_calls: [{ id: 'call_2', type: 'function', function: { name: 'read_file', arguments: '{}' } }],
      },
    ])
  })

  it('converts image data parts to data URLs and keeps text order', () => {
    const messages = convertMessages([
      {
        role: 1,
        content: [
          { value: 'what is this?' },
          { mimeType: 'image/png', data: new Uint8Array([1, 2, 3]) },
          { type: 'text', text: 'after image' },
        ],
      },
    ])
    expect(messages).toEqual([
      {
        role: 'user',
        content: [
          { type: 'text', text: 'what is this?' },
          { type: 'image_url', image_url: { url: 'data:image/png;base64,AQID' } },
          { type: 'text', text: 'after image' },
        ],
      },
    ])
  })

  it('accepts base64 image strings and ignores non-image data parts', () => {
    const messages = convertMessages([
      {
        role: 1,
        content: [
          { mimeType: 'image/jpeg', data: 'AQID' },
          { mimeType: 'audio/wav', data: new Uint8Array([9]) },
          { value: 'caption' },
        ],
      },
    ])
    expect(messages).toEqual([
      {
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AQID' } },
          { type: 'text', text: 'caption' },
        ],
      },
    ])
  })

  it('emits tool results before accompanying user text', () => {
    const messages = convertMessages([
      {
        role: 1,
        content: [
          { value: 'follow-up' },
          { callId: 'call_9', content: [{ value: 'ok' }] },
        ],
      },
    ])
    expect(messages).toEqual([
      { role: 'tool', tool_call_id: 'call_9', content: 'ok' },
      { role: 'user', content: 'follow-up' },
    ])
  })

  it('serializes string tool inputs verbatim and falls back for missing input', () => {
    const messages = convertMessages([
      { role: 2, content: [{ callId: 'a', name: 'one', input: '{"x":1}' }, { callId: 'b', name: 'two', input: undefined }] },
    ])
    expect(messages[0]?.tool_calls?.map(call => call.function.arguments)).toEqual(['{"x":1}', '{}'])
  })

  it('extracts tool result text from mixed content parts', () => {
    expect(toolResultText('plain')).toBe('plain')
    expect(toolResultText([{ value: 'a' }, { text: 'b' }, { mimeType: 'image/png', data: 'x' }])).toBe('a\nb')
  })
})

describe('convertTools', () => {
  const schema = {
    type: 'object',
    properties: { query: { type: 'string' } },
    required: ['query'],
  }

  it('converts tools with schema and leaves Auto mode unforced', () => {
    const converted = convertTools(
      [{ name: 'gooftoken_web_search', description: 'search', inputSchema: schema }],
      1,
    )
    expect(converted).toEqual({
      tools: [
        {
          type: 'function',
          function: { name: 'gooftoken_web_search', description: 'search', parameters: schema },
        },
      ],
    })
    expect(converted.tool_choice).toBeUndefined()
  })

  it('forces tool_choice when toolMode is Required', () => {
    const converted = convertTools([{ name: 't', description: 'd', inputSchema: schema }], 2)
    expect(converted.tool_choice).toBe('required')
    expect(convertTools([{ name: 't', description: 'd', inputSchema: schema }], 'required').tool_choice).toBe('required')
  })

  it('fills a default schema and skips empty tool lists', () => {
    const converted = convertTools([{ name: 't', description: 'd' }], 2)
    expect(converted.tools?.[0]?.function.parameters).toEqual({ type: 'object', properties: {} })
    expect(convertTools([], 2)).toEqual({})
    expect(convertTools(undefined, 2)).toEqual({})
  })
})

describe('buildChatRequest', () => {
  it('builds a streaming request and includes optional tools', () => {
    const simple = buildChatRequest({
      model: 'deepseek-v4.1-pro-standard',
      messages: [{ role: 1, content: [{ value: 'hello' }] }],
    })
    expect(simple).toEqual({
      model: 'deepseek-v4.1-pro-standard',
      messages: [{ role: 'user', content: 'hello' }],
      stream: true,
    })

    const withTools = buildChatRequest({
      model: 'deepseek-v4.1-pro-standard',
      messages: [{ role: 1, content: [{ value: 'search' }] }],
      tools: [{ name: 'gooftoken_web_search', description: 'search', inputSchema: { type: 'object' } }],
      toolMode: 2,
    })
    expect(withTools.tool_choice).toBe('required')
    expect(withTools.tools?.[0]?.function.name).toBe('gooftoken_web_search')
  })
})
