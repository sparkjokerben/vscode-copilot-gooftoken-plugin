/** Extension entry: wires the LM provider, sidebar panel, status bar, commands and search tool. */
import * as vscode from 'vscode'

import { GoofTokenService, type Logger } from '../../gooftoken-harness-core/src/index.js'

import { GoofTokenController } from './controller.js'
import { GoofTokenViewProvider, VIEW_ID } from './panel.js'
import { GoofTokenChatProvider } from './provider.js'
import { registerSearchTool } from './search.js'
import { createStateStore } from './store.js'

const VENDOR = 'gooftoken'

function redact(text: string): string {
  return text
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, 'sk-***')
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer ***')
}

function createLogger(output: vscode.OutputChannel): Logger {
  const write = (level: string, args: unknown[]): void => {
    if (args.length === 0) return
    const text = args
      .map(arg => (typeof arg === 'string' ? arg : arg instanceof Error ? arg.message : String(arg)))
      .join(' ')
    output.appendLine(`[${level}] ${redact(text)}`)
  }
  return {
    debug: (...args) => write('debug', args),
    info: (...args) => write('info', args),
    warn: (...args) => write('warn', args),
    error: (...args) => write('error', args),
  }
}

export function activate(context: vscode.ExtensionContext): void {
  const output = vscode.window.createOutputChannel('GoofToken')
  context.subscriptions.push(output)
  const logger = createLogger(output)

  const store = createStateStore(context.secrets, context.globalState)
  const service = new GoofTokenService({ harness: 'vscode-copilot', store, logger })
  const version = typeof context.extension?.packageJSON?.version === 'string'
    ? context.extension.packageJSON.version
    : '0.1.0'
  const controller = new GoofTokenController({
    service,
    memento: context.globalState,
    version,
    logger,
    openExternal: url => Promise.resolve(vscode.env.openExternal(vscode.Uri.parse(url))),
  })
  context.subscriptions.push(controller)

  const provider = new GoofTokenChatProvider({ service, logger })
  context.subscriptions.push(provider)
  context.subscriptions.push(vscode.lm.registerLanguageModelChatProvider(VENDOR, provider))
  context.subscriptions.push(controller.onDidChangeModels(() => provider.notifyModelsChanged()))
  context.subscriptions.push(registerSearchTool(service, logger))

  const panel = new GoofTokenViewProvider(controller, context.extensionUri)
  context.subscriptions.push(panel)
  context.subscriptions.push(vscode.window.registerWebviewViewProvider(VIEW_ID, panel))

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100)
  statusBar.name = 'GoofToken'
  statusBar.command = 'gooftoken.openPanel'
  context.subscriptions.push(statusBar)
  let statusSequence = 0
  const updateStatusBar = async (): Promise<void> => {
    const enabled = vscode.workspace.getConfiguration('gooftoken').get<boolean>('statusBar.enabled', true)
    if (!enabled) {
      statusBar.hide()
      return
    }
    const sequence = ++statusSequence
    try {
      const state = await controller.getPanelState()
      if (sequence !== statusSequence) return
      statusBar.text = state.usageSummary
      statusBar.tooltip = ['GoofToken', ...state.accountLines, ...state.usageLines, '点击打开 GoofToken 面板'].join('\n')
      statusBar.show()
    } catch (error) {
      logger.debug(`更新状态栏失败：${error instanceof Error ? error.message : String(error)}`)
    }
  }
  context.subscriptions.push(controller.onDidChange(() => {
    void updateStatusBar()
  }))
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration(event => {
    if (event.affectsConfiguration('gooftoken.statusBar.enabled')) void updateStatusBar()
  }))

  const notifyError = (): void => {
    if (controller.lastError) void vscode.window.showErrorMessage(`GoofToken：${controller.lastError}`)
  }

  context.subscriptions.push(
    vscode.commands.registerCommand('gooftoken.login', async () => {
      const ok = await controller.login()
      if (!ok) notifyError()
    }),
    vscode.commands.registerCommand('gooftoken.logout', async () => {
      await controller.logout()
      await updateStatusBar()
    }),
    vscode.commands.registerCommand('gooftoken.refresh', async () => {
      const errors = await controller.refresh({ force: true })
      if (errors.length > 0) void vscode.window.showErrorMessage(`GoofToken：${errors.join('；')}`)
      await updateStatusBar()
    }),
    vscode.commands.registerCommand('gooftoken.setManualKey', async () => {
      const key = await vscode.window.showInputBox({
        title: 'GoofToken 手动 API Key',
        prompt: '粘贴 GoofToken 网关的 API Key；仅保存在 VS Code SecretStorage 中。',
        password: true,
        ignoreFocusOut: true,
        validateInput: value => (value.trim().length > 0 ? undefined : 'API Key 不能为空。'),
      })
      if (key === undefined) return
      const ok = await controller.setManualKey(key)
      if (!ok) notifyError()
      await updateStatusBar()
    }),
    vscode.commands.registerCommand('gooftoken.openPanel', async () => {
      await vscode.commands.executeCommand(`${VIEW_ID}.focus`)
    }),
    vscode.commands.registerCommand('gooftoken.openSettings', async () => {
      await vscode.commands.executeCommand('workbench.action.openSettings', 'gooftoken')
    }),
  )

  void updateStatusBar()
  void controller.refresh({ force: false }).then(errors => {
    if (errors.length > 0) logger.debug(`后台刷新 GoofToken 失败：${errors.join('；')}`)
  })
}
