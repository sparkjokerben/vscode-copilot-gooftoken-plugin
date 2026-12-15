/** GoofToken web search tool usable by any Copilot Chat model. */
import * as vscode from 'vscode'

import {
  formatSearchResults,
  messageOf,
  type GoofTokenService,
  type Logger,
} from '../../gooftoken-harness-core/src/index.js'

export const SEARCH_TOOL_NAME = 'gooftoken_web_search'

export interface WebSearchToolInput {
  query: string
}

export function searchResultLimit(): number {
  const configured = vscode.workspace.getConfiguration('gooftoken').get<number>('searchResultLimit', 5)
  const value = typeof configured === 'number' && Number.isFinite(configured) ? Math.trunc(configured) : 5
  return Math.min(Math.max(value, 1), 20)
}

export function registerSearchTool(service: GoofTokenService, logger?: Logger): vscode.Disposable {
  return vscode.lm.registerTool<WebSearchToolInput>(SEARCH_TOOL_NAME, {
    async invoke(options, token) {
      const query = typeof options.input?.query === 'string' ? options.input.query.trim() : ''
      if (!query) throw new Error('搜索关键词不能为空。')
      if (token.isCancellationRequested) throw new vscode.CancellationError()
      try {
        const response = await service.search(query, searchResultLimit())
        if (token.isCancellationRequested) throw new vscode.CancellationError()
        return new vscode.LanguageModelToolResult([
          new vscode.LanguageModelTextPart(formatSearchResults(response)),
        ])
      } catch (error) {
        if (token.isCancellationRequested) throw new vscode.CancellationError()
        logger?.warn(`GoofToken 网页搜索失败：${messageOf(error)}`)
        throw new Error(messageOf(error), { cause: error })
      }
    },
    prepareInvocation(options) {
      const query = typeof options.input?.query === 'string' ? options.input.query.trim() : ''
      return { invocationMessage: query ? `GoofToken 搜索：${query}` : 'GoofToken 网页搜索' }
    },
  })
}
