import { describe, expect, it } from 'vitest'

import {
  ChatCompletionStream,
  ToolCallAccumulator,
  createSseDecoder,
  parseChatCompletionChunk,
  parseChatCompletionResponse,
  parseToolArguments,
} from '../src/stream.js'

function chunk(content: Record<string, unknown>): string {
  return `data: ${JSON.stringify(content)}\n\n`
}

describe('createSseDecoder', () => {
  it('buffers partial lines and emits complete data events', () => {
    const decoder = createSseDecoder()
    expect(decoder.push('data: {"choices":[{"delta":{"content":"你')).toEqual([])
    expect(decoder.push('好"}}]}\n\n')).toEqual(['{"choices":[{"delta":{"content":"你好"}}]}'])
  })

  it('joins multiple data lines and ignores comments and other fields', () => {
    const decoder = createSseDecoder()
    expect(decoder.push(': keepalive\n\nevent: message\nid: 1\ndata: line1\ndata: line2\n\n')).toEqual([
      'line1\nline2',
    ])
  })

  it('handles CRLF split across chunks and trailing data on flush', () => {
    const decoder = createSseDecoder()
    expect(decoder.push('data: a\r')).toEqual([])
    expect(decoder.push('\n\r\n')).toEqual(['a'])
    expect(decoder.push('data: tail')).toEqual([])
    expect(decoder.flush()).toEqual(['tail'])
    expect(decoder.flush()).toEqual([])
  })
})

describe('parseChatCompletionChunk', () => {
  it('extracts content, reasoning, finish reason and usage', () => {
    const delta = parseChatCompletionChunk(
      JSON.stringify({
        choices: [
          {
            delta: { content: 'hi', reasoning_content: 'thinking' },
            finish_reason: 'stop',
          },
        ],
        usage: { prompt_tokens: 3, completion_tokens: 1 },
      }),
    )
    expect(delta).toEqual({
      text: 'hi',
      reasoning: 'thinking',
      toolCalls: [],
      finishReason: 'stop',
      usage: { prompt_tokens: 3, completion_tokens: 1 },
    })
  })

  it('parses tool call deltas, including argument-only fragments', () => {
    const first = parseChatCompletionChunk(
      JSON.stringify({
        choices: [
          {
            delta: {
              tool_calls: [
                { index: 0, id: 'call_abc', type: 'function', function: { name: 'gooftoken_web_search', arguments: '{"query":' } },
              ],
            },
          },
        ],
      }),
    )
    expect(first.toolCalls).toEqual([
      { index: 0, id: 'call_abc', name: 'gooftoken_web_search', arguments: '{"query":' },
    ])

    const second = parseChatCompletionChunk(
      JSON.stringify({
        choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '"go"}' } }] } }],
      }),
    )
    expect(second.toolCalls).toEqual([{ index: 0, arguments: '"go"}' }])
  })

  it('handles [DONE], invalid payloads and error objects', () => {
    expect(parseChatCompletionChunk('[DONE]')).toEqual({ text: '', reasoning: '', toolCalls: [], done: true })
    expect(parseChatCompletionChunk('not json')).toEqual({ text: '', reasoning: '', toolCalls: [] })
    expect(parseChatCompletionChunk('{"error":{"message":"bad key"}}')).toEqual({
      text: '',
      reasoning: '',
      toolCalls: [],
      error: 'bad key',
    })
  })
})

describe('ChatCompletionStream', () => {
  it('streams text chunks, ignores reasoning and stops at [DONE]', () => {
    const texts: string[] = []
    const stream = new ChatCompletionStream(text => texts.push(text))
    const raw = [
      chunk({ choices: [{ delta: { reasoning_content: 'secret' } }] }),
      chunk({ choices: [{ delta: { content: '你' } }] }),
      chunk({ choices: [{ delta: { content: '好' } }] }),
      'data: [DONE]\n\n',
      chunk({ choices: [{ delta: { content: 'ignored' } }] }),
    ].join('')
    stream.push(raw.slice(0, 37))
    stream.push(raw.slice(37))
    stream.end()
    expect(texts).toEqual(['你', '好'])
    expect(stream.isDone).toBe(true)
    expect(stream.error).toBeUndefined()
  })

  it('aggregates fragmented tool calls in index order', () => {
    const stream = new ChatCompletionStream()
    stream.push(
      chunk({
        choices: [
          {
            delta: {
              tool_calls: [
                { index: 0, id: 'call_a', function: { name: 'gooftoken_web_search', arguments: '{"query":' } },
                { index: 1, id: 'call_b', function: { name: 'read_file', arguments: '{"path":"a.ts"}' } },
              ],
            },
          },
        ],
      }),
    )
    stream.push(
      chunk({
        choices: [
          {
            delta: {
              tool_calls: [{ index: 0, function: { arguments: '"go 1.23"}' } }],
            },
            finish_reason: 'tool_calls',
          },
        ],
      }),
    )
    stream.push('data: [DONE]\n\n')
    stream.end()
    expect(stream.result).toEqual({
      toolCalls: [
        { id: 'call_a', name: 'gooftoken_web_search', input: { query: 'go 1.23' } },
        { id: 'call_b', name: 'read_file', input: { path: 'a.ts' } },
      ],
      finishReason: 'tool_calls',
    })
  })

  it('synthesizes missing ids and parses tool calls without [DONE]', () => {
    const stream = new ChatCompletionStream()
    stream.push(chunk({ choices: [{ delta: { tool_calls: [{ index: 2, function: { name: 't', arguments: '' } }] } }] }))
    stream.end()
    expect(stream.result.toolCalls).toEqual([{ id: 'call_2', name: 't', input: {} }])
  })

  it('surfaces SSE error payloads', () => {
    const stream = new ChatCompletionStream()
    stream.push(chunk({ error: { message: '额度不足' } }))
    expect(stream.isDone).toBe(true)
    expect(stream.error).toBe('额度不足')
  })
})

describe('parseToolArguments', () => {
  it('parses objects and wraps invalid or non-object arguments', () => {
    expect(parseToolArguments('')).toEqual({})
    expect(parseToolArguments(' {"a":1} ')).toEqual({ a: 1 })
    expect(parseToolArguments('[1,2]')).toEqual({ value: [1, 2] })
    expect(parseToolArguments('{oops')).toEqual({ raw: '{oops' })
  })

  it('accumulates deltas independently', () => {
    const accumulator = new ToolCallAccumulator()
    accumulator.add([{ index: 0, id: 'x', name: 'na', arguments: '{"a":' }])
    accumulator.add([{ index: 0, name: 'me', arguments: '1}' }])
    expect(accumulator.finish()).toEqual([{ id: 'x', name: 'name', input: { a: 1 } }])
  })
})

describe('parseChatCompletionResponse', () => {
  it('parses non-streaming text and tool calls', () => {
    const parsed = parseChatCompletionResponse(
      JSON.stringify({
        choices: [
          {
            message: {
              content: 'done',
              tool_calls: [{ id: 'call_1', type: 'function', function: { name: 'search', arguments: '{"query":"x"}' } }],
            },
            finish_reason: 'tool_calls',
          },
        ],
        usage: { total_tokens: 9 },
      }),
    )
    expect(parsed).toEqual({
      text: 'done',
      toolCalls: [{ id: 'call_1', name: 'search', input: { query: 'x' } }],
      finishReason: 'tool_calls',
      usage: { total_tokens: 9 },
    })
  })

  it('reports invalid JSON and error payloads', () => {
    expect(parseChatCompletionResponse('nope').error).toContain('无法解析')
    expect(parseChatCompletionResponse('{"error":"denied"}').error).toBe('denied')
  })
})
