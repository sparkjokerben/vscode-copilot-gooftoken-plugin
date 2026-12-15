/** VS Code language model chat provider backed by the GoofToken gateway. */
import * as vscode from 'vscode'

import {
  GoofTokenError,
  messageOf,
  type GoofTokenService,
  type Logger,
} from '../../gooftoken-harness-core/src/index.js'

import {
  buildChatRequest,
  type ChatRequestMessageLike,
  type ChatToolLike,
} from './chat.js'
import { selectedCatalogModels, toChatModelInformation } from './models.js'
import {
  ChatCompletionStream,
  parseChatCompletionResponse,
  type ParsedChatResponse,
} from './stream.js'
import { estimateInputTokens, type TokenMessageLike } from './tokens.js'

export interface GoofTokenChatProviderOptions {
  service: GoofTokenService
  logger?: Logger
}

async function describeHttpError(response: Response): Promise<string> {
  let detail = ''
  try {
    const text = await response.text()
    if (text) {
      let payload: unknown
      try {
        payload = JSON.parse(text)
      } catch {
        payload = undefined
      }
      if (typeof payload === 'object' && payload !== null) {
        const record = payload as Record<string, unknown>
        const error = record.error
        if (typeof error === 'string') detail = error
        else if (typeof error === 'object' && error !== null) {
          const message = (error as Record<string, unknown>).message
          if (typeof message === 'string') detail = message
        } else if (typeof record.message === 'string') {
          detail = record.message
        }
      }
      if (!detail) detail = text.slice(0, 200).trim()
    }
  } catch {
    // 忽略响应体读取失败，只保留状态码。
  }
  const suffix = detail ? `：${detail}` : ''
  if (response.status === 401 || response.status === 403) {
    return `GoofToken 鉴权失败（HTTP ${response.status}）${suffix}。请登录或检查 API Key。`
  }
  if (response.status === 404) {
    return `GoofToken 网关未找到该模型或接口（HTTP 404）${suffix}。`
  }
  if (response.status === 429) {
    return `GoofToken 请求过于频繁或额度不足（HTTP 429）${suffix}。`
  }
  return `GoofToken 请求失败（HTTP ${response.status}）${suffix}。`
}

export class GoofTokenChatProvider implements vscode.LanguageModelChatProvider, vscode.Disposable {
  private readonly infoEmitter = new vscode.EventEmitter<void>()
  readonly onDidChangeLanguageModelChatInformation: vscode.Event<void> = this.infoEmitter.event
  private loginPrompted = false
  private keyPrompted = false

  constructor(private readonly options: GoofTokenChatProviderOptions) {}

  notifyModelsChanged(): void {
    this.infoEmitter.fire()
  }

  dispose(): void {
    this.infoEmitter.dispose()
  }

  async provideLanguageModelChatInformation(
    options: vscode.PrepareLanguageModelChatModelOptions,
    token: vscode.CancellationToken,
  ): Promise<vscode.LanguageModelChatInformation[]> {
    if (token.isCancellationRequested) return []
    let state
    try {
      state = await this.options.service.getState()
    } catch (error) {
      this.log('warn', `读取 GoofToken 状态失败：${messageOf(error)}`)
      return []
    }
    if (!state.grant && !state.credential?.value) {
      if (!options.silent) this.promptLogin()
      return []
    }
    try {
      const snapshot = await this.options.service.setupSnapshot()
      if (token.isCancellationRequested) return []
      return selectedCatalogModels(snapshot.catalog, snapshot.selection).map(toChatModelInformation)
    } catch (error) {
      this.log('warn', `读取 GoofToken 模型目录失败：${messageOf(error)}`)
      if (!options.silent && error instanceof GoofTokenError && error.code === 'PROVISION_UNAVAILABLE') {
        this.promptManualKey()
      }
      return []
    }
  }

  async provideLanguageModelChatResponse(
    model: vscode.LanguageModelChatInformation,
    messages: readonly vscode.LanguageModelChatRequestMessage[],
    options: vscode.ProvideLanguageModelChatResponseOptions,
    progress: vscode.Progress<vscode.LanguageModelResponsePart>,
    token: vscode.CancellationToken,
  ): Promise<void> {
    if (token.isCancellationRequested) throw new vscode.CancellationError()
    let credentials
    try {
      credentials = await this.options.service.ensureCredentials()
    } catch (error) {
      throw new Error(messageOf(error), { cause: error })
    }
    if (token.isCancellationRequested) throw new vscode.CancellationError()

    const requestBody = buildChatRequest({
      model: model.id,
      messages: messages as readonly ChatRequestMessageLike[],
      tools: options.tools as readonly ChatToolLike[] | undefined,
      toolMode: options.toolMode,
    })

    const abort = new AbortController()
    const subscription = token.onCancellationRequested(() => abort.abort())
    try {
      const url = `${credentials.gatewayBaseUrl.replace(/\/+$/, '')}/v1/chat/completions`
      let response: Response
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: {
            authorization: `Bearer ${credentials.key}`,
            'content-type': 'application/json',
            accept: 'text/event-stream, application/json',
          },
          body: JSON.stringify(requestBody),
          signal: abort.signal,
        })
      } catch (error) {
        if (token.isCancellationRequested) throw new vscode.CancellationError()
        throw new Error(`无法连接 GoofToken 网关：${messageOf(error)}`, { cause: error })
      }
      if (!response.ok) throw new Error(await describeHttpError(response))

      const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''
      if (contentType.includes('application/json')) {
        this.reportParsedResponse(parseChatCompletionResponse(await response.text()), progress, token)
        return
      }
      await this.streamResponse(response, progress, token, abort)
    } finally {
      subscription.dispose()
    }
  }

  async provideTokenCount(
    _model: vscode.LanguageModelChatInformation,
    text: string | vscode.LanguageModelChatRequestMessage,
    _token: vscode.CancellationToken,
  ): Promise<number> {
    return estimateInputTokens(text as string | TokenMessageLike)
  }

  private reportParsedResponse(
    parsed: ParsedChatResponse,
    progress: vscode.Progress<vscode.LanguageModelResponsePart>,
    token: vscode.CancellationToken,
  ): void {
    if (parsed.error) throw new Error(parsed.error)
    if (token.isCancellationRequested) throw new vscode.CancellationError()
    if (parsed.text) progress.report(new vscode.LanguageModelTextPart(parsed.text))
    for (const call of parsed.toolCalls) {
      progress.report(new vscode.LanguageModelToolCallPart(call.id, call.name, call.input))
    }
  }

  private async streamResponse(
    response: Response,
    progress: vscode.Progress<vscode.LanguageModelResponsePart>,
    token: vscode.CancellationToken,
    abort: AbortController,
  ): Promise<void> {
    const body = response.body
    if (!body) {
      const parsed = parseChatCompletionResponse(await response.text())
      this.reportParsedResponse(parsed, progress, token)
      return
    }
    const reader = body.getReader()
    const decoder = new TextDecoder()
    const stream = new ChatCompletionStream(text => {
      if (text) progress.report(new vscode.LanguageModelTextPart(text))
    })
    try {
      while (true) {
        if (token.isCancellationRequested) throw new vscode.CancellationError()
        const { done, value } = await reader.read()
        if (done) break
        if (value) stream.push(decoder.decode(value, { stream: true }))
        if (stream.isDone) {
          await reader.cancel().catch(() => undefined)
          break
        }
      }
      stream.push(decoder.decode())
      stream.end()
    } catch (error) {
      if (error instanceof vscode.CancellationError || token.isCancellationRequested) {
        throw new vscode.CancellationError()
      }
      abort.abort()
      throw new Error(`读取 GoofToken 响应失败：${messageOf(error)}`, { cause: error })
    } finally {
      try {
        reader.releaseLock()
      } catch {
        // reader 已被取消或释放。
      }
    }
    if (stream.error) throw new Error(stream.error)
    if (token.isCancellationRequested) throw new vscode.CancellationError()
    for (const call of stream.result.toolCalls) {
      progress.report(new vscode.LanguageModelToolCallPart(call.id, call.name, call.input))
    }
  }

  private log(level: 'debug' | 'info' | 'warn' | 'error', message: string): void {
    const logger: Logger | undefined = this.options.logger
    if (!logger) return
    logger[level](message)
  }

  private promptLogin(): void {
    if (this.loginPrompted) return
    this.loginPrompted = true
    void vscode.window
      .showInformationMessage(
        'GoofToken 尚未登录。登录后即可在 Copilot Chat 中使用 GoofToken 模型。',
        '登录 GoofToken',
      )
      .then(choice => {
        this.loginPrompted = false
        if (choice) void vscode.commands.executeCommand('gooftoken.login')
      })
  }

  private promptManualKey(): void {
    if (this.keyPrompted) return
    this.keyPrompted = true
    void vscode.window
      .showWarningMessage(
        'GoofToken 一键配置接口不可用，请使用手动 API Key。',
        '设置手动 API Key',
      )
      .then(choice => {
        this.keyPrompted = false
        if (choice) void vscode.commands.executeCommand('gooftoken.setManualKey')
      })
  }
}
