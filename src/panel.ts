/** Sidebar webview provider: renders HTML and bridges messages to the controller. */
import { randomBytes } from 'node:crypto'
import * as vscode from 'vscode'

import type { GoofTokenController } from './controller.js'
import { buildPanelHtml } from './panelHtml.js'

export const VIEW_ID = 'gooftoken.panel'

function safeExternalUrl(raw: string): string | undefined {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return undefined
  }
  if (url.protocol === 'https:') return url.toString()
  if (url.protocol === 'http:') {
    const host = url.hostname.toLowerCase()
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]') return url.toString()
  }
  return undefined
}

export class GoofTokenViewProvider implements vscode.WebviewViewProvider, vscode.Disposable {
  private view: vscode.WebviewView | undefined
  private disposables: vscode.Disposable[] = []

  constructor(
    private readonly controller: GoofTokenController,
    private readonly extensionUri: vscode.Uri,
  ) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.cleanup()
    this.view = webviewView
    const mediaRoot = vscode.Uri.joinPath(this.extensionUri, 'media')
    webviewView.webview.options = { enableScripts: true, localResourceRoots: [mediaRoot] }
    const iconUri = webviewView.webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot, 'icon.svg')).toString()
    const nonce = randomBytes(16).toString('base64')
    webviewView.webview.html = buildPanelHtml({
      cspSource: webviewView.webview.cspSource,
      iconUri,
      nonce,
    })
    this.disposables.push(
      webviewView.webview.onDidReceiveMessage((message: unknown) => {
        void this.handleMessage(message)
      }),
      webviewView.onDidDispose(() => {
        this.cleanup()
      }),
      this.controller.onDidChange(() => {
        void this.postState()
      }),
    )
    void this.postState()
  }

  dispose(): void {
    this.cleanup()
  }

  private cleanup(): void {
    for (const disposable of this.disposables) disposable.dispose()
    this.disposables = []
    this.view = undefined
  }

  private async postState(): Promise<void> {
    const view = this.view
    if (!view) return
    try {
      const state = await this.controller.getPanelState()
      if (this.view !== view) return
      await view.webview.postMessage({ type: 'state', state })
    } catch {
      // Webview 可能已关闭。
    }
  }

  private async postToWebview(message: unknown): Promise<void> {
    const view = this.view
    if (!view) return
    try {
      await view.webview.postMessage(message)
    } catch {
      // Webview 可能已关闭。
    }
  }

  private async handleMessage(raw: unknown): Promise<void> {
    if (!raw || typeof raw !== 'object') return
    const message = raw as Record<string, unknown>
    try {
      switch (message.type) {
        case 'ready': {
          await this.postState()
          const state = await this.controller.getPanelState()
          if (state.hasAuth) await this.controller.refresh({ force: false })
          break
        }
        case 'login':
          void this.controller.login()
          break
        case 'cancelLogin':
          await this.controller.cancelLogin()
          break
        case 'logout':
          await this.controller.logout()
          break
        case 'refresh':
          await this.controller.refresh({ force: true })
          break
        case 'saveSelection': {
          const ids = Array.isArray(message.ids)
            ? message.ids.filter((id): id is string => typeof id === 'string')
            : []
          await this.controller.saveSelection(ids)
          break
        }
        case 'setManualKey': {
          if (typeof message.key !== 'string' || !message.key.trim()) {
            this.controller.reportError('API Key 不能为空。')
            break
          }
          const gateway = typeof message.gateway === 'string' ? message.gateway : undefined
          await this.controller.setManualKey(message.key, gateway)
          break
        }
        case 'copyModelId': {
          if (typeof message.id !== 'string' || !message.id) break
          await vscode.env.clipboard.writeText(message.id)
          await this.postToWebview({ type: 'copied', id: message.id })
          break
        }
        case 'copyText': {
          if (typeof message.text !== 'string' || !message.text || message.text.length > 512) break
          await vscode.env.clipboard.writeText(message.text)
          await this.postToWebview({ type: 'copiedText' })
          break
        }
        case 'openExternal': {
          if (typeof message.url !== 'string') break
          const url = safeExternalUrl(message.url)
          if (url) await vscode.env.openExternal(vscode.Uri.parse(url))
          break
        }
        case 'openSettings':
          await vscode.commands.executeCommand('workbench.action.openSettings', 'gooftoken')
          break
        default:
          break
      }
    } catch (error) {
      this.controller.reportError(error)
    }
  }
}
