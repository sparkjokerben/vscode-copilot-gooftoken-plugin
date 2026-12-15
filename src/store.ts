/** VS Code SecretStorage / globalState adapter for the core StateStore contract. */
import type { GatewayUsage, StateStore, StoredState } from '../../gooftoken-harness-core/src/index.js'

export interface SecretStorageLike {
  get(key: string): PromiseLike<string | undefined>
  store(key: string, value: string): PromiseLike<void>
  delete(key: string): PromiseLike<void>
}

export interface MementoLike {
  get<T>(key: string): T | undefined
  update(key: string, value: unknown): PromiseLike<void>
}

export const SECRET_KEYS = {
  grant: 'gooftoken.grant',
  credential: 'gooftoken.credential',
  pendingLogin: 'gooftoken.pendingLogin',
} as const

export const MEMENTO_KEYS = {
  account: 'gooftoken.account',
  selection: 'gooftoken.selection',
  usageCache: 'gooftoken.usageCache',
} as const

type JsonRecord = Record<string, unknown>

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseObject(value: unknown): JsonRecord | undefined {
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return undefined
    try {
      const parsed: unknown = JSON.parse(text)
      return isRecord(parsed) ? parsed : undefined
    } catch {
      return undefined
    }
  }
  return isRecord(value) ? value : undefined
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function readNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function parseGrant(raw: string | undefined): StoredState['grant'] {
  const value = parseObject(raw)
  if (!value) return undefined
  const accessToken = readString(value.accessToken)
  if (!accessToken) return undefined
  return {
    issuer: readString(value.issuer) ?? '',
    clientId: readString(value.clientId) ?? '',
    accessToken,
    refreshToken: readString(value.refreshToken) ?? '',
    expiresAt: readNumber(value.expiresAt) ?? 0,
  }
}

function parseCredential(raw: string | undefined): StoredState['credential'] {
  const value = parseObject(raw)
  if (!value) return undefined
  const source = value.source
  const key = readString(value.value)
  const gatewayBaseUrl = readString(value.gatewayBaseUrl)
  if ((source !== 'auto' && source !== 'manual') || !key || !gatewayBaseUrl) return undefined
  const credential: NonNullable<StoredState['credential']> = {
    source,
    value: key,
    gatewayBaseUrl,
    configuredAt: readNumber(value.configuredAt) ?? 0,
  }
  const keyId = readNumber(value.keyId)
  if (keyId !== undefined) credential.keyId = keyId
  const keyName = readString(value.keyName)
  if (keyName !== undefined) credential.keyName = keyName
  return credential
}

function parsePending(raw: string | undefined): StoredState['pendingLogin'] {
  const value = parseObject(raw)
  if (!value) return undefined
  const deviceCode = readString(value.deviceCode)
  const userCode = readString(value.userCode)
  const authorizationUrl = readString(value.authorizationUrl)
  if (!deviceCode || !userCode || !authorizationUrl) return undefined
  return {
    deviceCode,
    userCode,
    authorizationUrl,
    expiresAt: readNumber(value.expiresAt) ?? 0,
    intervalMs: readNumber(value.intervalMs) ?? 5_000,
    startedAt: readNumber(value.startedAt) ?? 0,
  }
}

function parseAccount(value: unknown): StoredState['account'] {
  const record = parseObject(value)
  if (!record) return undefined
  return record as StoredState['account']
}

function parseSelection(value: unknown): StoredState['selection'] {
  const record = parseObject(value)
  if (!record) return undefined
  if (!Array.isArray(record.ids)) return undefined
  const ids = record.ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
  if (ids.length === 0) return undefined
  return {
    ids: [...new Set(ids)],
    defaultModel: readString(record.defaultModel) ?? ids[0]!,
    fallback: record.fallback === true,
  }
}

async function writeSecret(
  secrets: SecretStorageLike,
  key: string,
  value: unknown,
): Promise<void> {
  if (value === undefined) await secrets.delete(key)
  else await secrets.store(key, JSON.stringify(value))
}

async function writeMemento(memento: MementoLike, key: string, value: unknown): Promise<void> {
  await memento.update(key, value === undefined ? undefined : value)
}

/** Store grant/key in SecretStorage and profile/selection in globalState. */
export function createStateStore(secrets: SecretStorageLike, memento: MementoLike): StateStore {
  let queue: Promise<void> = Promise.resolve()
  const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
    const result = queue.then(task, task)
    queue = result.then(() => undefined, () => undefined)
    return result
  }

  return {
    read(): Promise<StoredState> {
      return enqueue(async () => {
        const [grantRaw, credentialRaw, pendingRaw] = await Promise.all([
          secrets.get(SECRET_KEYS.grant),
          secrets.get(SECRET_KEYS.credential),
          secrets.get(SECRET_KEYS.pendingLogin),
        ])
        const state: StoredState = { version: 1 }
        const grant = parseGrant(grantRaw)
        if (grant) state.grant = grant
        const credential = parseCredential(credentialRaw)
        if (credential) state.credential = credential
        const pendingLogin = parsePending(pendingRaw)
        if (pendingLogin) state.pendingLogin = pendingLogin
        const account = parseAccount(memento.get(MEMENTO_KEYS.account))
        if (account) state.account = account
        const selection = parseSelection(memento.get(MEMENTO_KEYS.selection))
        if (selection) state.selection = selection
        return state
      })
    },
    write(state: StoredState): Promise<void> {
      return enqueue(async () => {
        await writeSecret(secrets, SECRET_KEYS.grant, state.grant)
        await writeSecret(secrets, SECRET_KEYS.credential, state.credential)
        await writeSecret(secrets, SECRET_KEYS.pendingLogin, state.pendingLogin)
        await writeMemento(memento, MEMENTO_KEYS.account, state.account)
        await writeMemento(memento, MEMENTO_KEYS.selection, state.selection)
      })
    },
    clear(): Promise<void> {
      return enqueue(async () => {
        await Promise.all([
          secrets.delete(SECRET_KEYS.grant),
          secrets.delete(SECRET_KEYS.credential),
          secrets.delete(SECRET_KEYS.pendingLogin),
        ])
        await Promise.all([
          memento.update(MEMENTO_KEYS.account, undefined),
          memento.update(MEMENTO_KEYS.selection, undefined),
        ])
      })
    },
  }
}

export interface UsageCacheEntry {
  usage: GatewayUsage
  at: number
}

export function readUsageCache(memento: MementoLike): UsageCacheEntry | undefined {
  const value = parseObject(memento.get(MEMENTO_KEYS.usageCache))
  if (!value) return undefined
  const usage = parseObject(value.usage)
  const at = readNumber(value.at)
  if (!usage || at === undefined) return undefined
  return { usage: usage as unknown as GatewayUsage, at }
}

export async function writeUsageCache(memento: MementoLike, usage: GatewayUsage, at = Date.now()): Promise<void> {
  await memento.update(MEMENTO_KEYS.usageCache, { usage, at })
}

export async function clearUsageCache(memento: MementoLike): Promise<void> {
  await memento.update(MEMENTO_KEYS.usageCache, undefined)
}
