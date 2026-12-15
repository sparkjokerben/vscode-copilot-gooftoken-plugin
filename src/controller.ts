/** Account, login, quota, model-catalog and selection state shared by UI and tools. */
import * as vscode from 'vscode'

import {
  messageOf,
  type GatewayModel,
  type GatewayUsage,
  type GoofTokenService,
  type Logger,
  type LoginPoll,
} from '../../gooftoken-harness-core/src/index.js'

import { buildPanelState } from './panelState.js'
import type { PanelState } from './protocol.js'
import {
  clearUsageCache,
  readUsageCache,
  writeUsageCache,
  type MementoLike,
} from './store.js'

const MAX_TRANSIENT_LOGIN_FAILURES = 8

export interface ControllerOptions {
  service: GoofTokenService
  memento: MementoLike
  version: string
  logger: Logger
  openExternal(url: string): PromiseLike<boolean>
  now?: () => number
  sleep?: (ms: number) => Promise<void>
}

export interface RefreshOptions {
  force?: boolean
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, ms)
  })
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message.trim()
  if (typeof error === 'string' && error.trim()) return error.trim()
  return '发生未知错误。'
}

export class GoofTokenController implements vscode.Disposable {
  private readonly stateEmitter = new vscode.EventEmitter<void>()
  readonly onDidChange: vscode.Event<void> = this.stateEmitter.event
  private readonly modelsEmitter = new vscode.EventEmitter<void>()
  readonly onDidChangeModels: vscode.Event<void> = this.modelsEmitter.event

  private catalog: GatewayModel[] | null = null
  private usage: GatewayUsage | undefined
  private error: string | undefined
  private loginTask: Promise<boolean> | null = null
  private loginRun = 0
  private refreshTask: Promise<string[]> | null = null
  private readonly now: () => number
  private readonly sleep: (ms: number) => Promise<void>

  constructor(private readonly options: ControllerOptions) {
    this.now = options.now ?? Date.now
    this.sleep = options.sleep ?? defaultSleep
    this.usage = readUsageCache(options.memento)?.usage
  }

  get lastError(): string | undefined {
    return this.error
  }

  private emit(): void {
    this.stateEmitter.fire()
  }

  private emitModels(): void {
    this.modelsEmitter.fire()
  }

  reportError(error: unknown): void {
    this.error = errorMessage(error)
    this.emit()
  }

  async getPanelState(): Promise<PanelState> {
    const status = await this.options.service.status()
    const state = await this.options.service.getState()
    const pending = state.pendingLogin && state.pendingLogin.expiresAt > this.now()
      ? {
          userCode: state.pendingLogin.userCode,
          authorizationUrl: state.pendingLogin.authorizationUrl,
          expiresAt: state.pendingLogin.expiresAt,
        }
      : undefined
    return buildPanelState({
      version: this.options.version,
      status,
      pendingLogin: pending,
      usage: this.usage,
      catalog: this.catalog,
      error: this.error,
      gatewayBaseUrl: this.options.service.config.gatewayUrl,
      now: this.now(),
    })
  }

  refresh(options: RefreshOptions = {}): Promise<string[]> {
    if (this.refreshTask) return this.refreshTask
    const task = this.runRefresh(options.force === true).finally(() => {
      if (this.refreshTask === task) this.refreshTask = null
    })
    this.refreshTask = task
    return task
  }

  private async runRefresh(force: boolean): Promise<string[]> {
    const errors: string[] = []
    try {
      const state = await this.options.service.getState()
      const hasAuth = Boolean(state.grant || state.credential?.value)
      if (!hasAuth) {
        this.catalog = null
        this.error = undefined
        this.emitModels()
        this.emit()
        return []
      }

      let forcedError: string | undefined
      if (force) {
        try {
          await this.options.service.models({ force: true })
        } catch (error) {
          forcedError = errorMessage(error)
        }
      }
      try {
        const snapshot = await this.options.service.setupSnapshot()
        this.catalog = snapshot.catalog
      } catch (error) {
        errors.push(errorMessage(error))
      }
      try {
        const usage = await this.options.service.usage({ force })
        this.usage = usage
        await writeUsageCache(this.options.memento, usage, this.now())
      } catch (error) {
        errors.push(errorMessage(error))
      }
      if (state.grant) {
        try {
          await this.options.service.refreshAccount()
        } catch (error) {
          this.options.logger.debug(`刷新 GoofToken 账号信息失败：${messageOf(error)}`)
        }
      }
      if (forcedError) errors.push(forcedError)
      const uniqueErrors = [...new Set(errors)]
      this.error = uniqueErrors.length > 0 ? uniqueErrors.join('；') : undefined
      this.emitModels()
      this.emit()
      return uniqueErrors
    } catch (error) {
      const message = errorMessage(error)
      this.error = message
      this.emit()
      return [message]
    }
  }

  login(): Promise<boolean> {
    if (this.loginTask) return this.loginTask
    const task = this.runLogin().finally(() => {
      if (this.loginTask === task) this.loginTask = null
    })
    this.loginTask = task
    return task
  }

  private async runLogin(): Promise<boolean> {
    const run = ++this.loginRun
    this.error = undefined
    this.emit()
    try {
      const challenge = await this.options.service.beginLogin()
      if (run !== this.loginRun) return true
      try {
        await this.options.openExternal(challenge.authorizationUrl)
      } catch {
        // 面板里也可手动点击“打开授权页”。
      }
      this.emit()
      let failures = 0
      while (run === this.loginRun) {
        let poll: LoginPoll
        try {
          poll = await this.options.service.pollLogin()
        } catch (error) {
          if (run !== this.loginRun) return true
          this.error = errorMessage(error)
          this.emit()
          return false
        }
        if (run !== this.loginRun) return true
        if (poll.status === 'authorized') {
          this.options.service.invalidateCaches()
          await this.refresh({ force: true })
          return !this.error
        }
        if (poll.status === 'pending') {
          failures = 0
          const remaining = Math.max(poll.challenge.expiresAt - this.now(), 0)
          const wait = Math.min(Math.max(poll.challenge.intervalMs, 1_000), remaining)
          if (wait > 0) await this.sleep(wait)
          continue
        }
        if (poll.status === 'error' && poll.retryable) {
          failures += 1
          if (failures >= MAX_TRANSIENT_LOGIN_FAILURES) {
            this.error = poll.message
            this.emit()
            return false
          }
          await this.sleep(Math.min(1_000 * failures, 10_000))
          continue
        }
        this.error = poll.message
        this.emit()
        return false
      }
      return true
    } catch (error) {
      if (run !== this.loginRun) return true
      this.error = errorMessage(error)
      this.emit()
      return false
    }
  }

  async cancelLogin(): Promise<void> {
    this.loginRun += 1
    this.loginTask = null
    try {
      await this.options.service.cancelLogin()
    } catch (error) {
      this.options.logger.debug(`取消 GoofToken 登录失败：${messageOf(error)}`)
    }
    this.error = undefined
    this.emit()
  }

  async logout(): Promise<void> {
    this.loginRun += 1
    this.loginTask = null
    try {
      await this.options.service.logout()
    } catch (error) {
      this.options.logger.warn(`退出 GoofToken 失败：${messageOf(error)}`)
    }
    this.catalog = null
    this.usage = undefined
    this.error = undefined
    try {
      await clearUsageCache(this.options.memento)
    } catch (error) {
      this.options.logger.debug(`清除 GoofToken 额度缓存失败：${messageOf(error)}`)
    }
    this.emitModels()
    this.emit()
  }

  async saveSelection(ids: readonly string[]): Promise<boolean> {
    try {
      const cleaned = ids.filter(id => typeof id === 'string' && id.trim()).map(id => id.trim())
      if (cleaned.length === 0) {
        this.error = '至少选择一个模型。'
        this.emit()
        return false
      }
      await this.options.service.saveSelection(cleaned)
      this.catalog = await this.options.service.models()
      this.error = undefined
      this.emitModels()
      this.emit()
      return true
    } catch (error) {
      this.error = errorMessage(error)
      this.emit()
      return false
    }
  }

  async setManualKey(key: string, gatewayBaseUrl?: string): Promise<boolean> {
    const apiKey = key.trim()
    if (!apiKey) {
      this.error = 'API Key 不能为空。'
      this.emit()
      return false
    }
    try {
      await this.options.service.setManualCredential(apiKey, gatewayBaseUrl?.trim() || undefined)
      this.options.service.invalidateCaches()
      this.error = undefined
      this.emitModels()
      this.emit()
      await this.refresh({ force: true })
      return !this.error
    } catch (error) {
      this.error = errorMessage(error)
      this.emit()
      return false
    }
  }

  dispose(): void {
    this.stateEmitter.dispose()
    this.modelsEmitter.dispose()
  }
}
