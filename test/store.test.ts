import { describe, expect, it } from 'vitest'

import type { GatewayUsage, StoredState } from '../../gooftoken-harness-core/src/index.js'

import {
  MEMENTO_KEYS,
  SECRET_KEYS,
  clearUsageCache,
  createStateStore,
  readUsageCache,
  writeUsageCache,
  type MementoLike,
  type SecretStorageLike,
} from '../src/store.js'

class FakeSecrets implements SecretStorageLike {
  readonly values = new Map<string, string>()

  async get(key: string): Promise<string | undefined> {
    return this.values.get(key)
  }

  async store(key: string, value: string): Promise<void> {
    this.values.set(key, value)
  }

  async delete(key: string): Promise<void> {
    this.values.delete(key)
  }
}

class FakeMemento implements MementoLike {
  readonly values = new Map<string, unknown>()

  get<T>(key: string): T | undefined {
    return this.values.get(key) as T | undefined
  }

  async update(key: string, value: unknown): Promise<void> {
    if (value === undefined) this.values.delete(key)
    else this.values.set(key, value)
  }
}

function fullState(): StoredState {
  return {
    version: 1,
    grant: {
      issuer: 'https://www.gooftoken.cloud',
      clientId: 'dsh-gooftoken-plugin',
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      expiresAt: 1_900_000_000_000,
    },
    pendingLogin: {
      deviceCode: 'device-code',
      userCode: 'ABCD-EFGH',
      authorizationUrl: 'https://www.gooftoken.cloud/oidc/device',
      expiresAt: 1_800_000_000_000,
      intervalMs: 5_000,
      startedAt: 1_700_000_000_000,
    },
    credential: {
      source: 'auto',
      value: 'sk-secret-key',
      keyId: 7,
      keyName: 'dsh-gooftoken-plugin',
      gatewayBaseUrl: 'https://code.gooftoken.cloud',
      configuredAt: 1_700_000_000_000,
    },
    account: {
      userId: 1,
      email: 'user@example.com',
      name: 'Goof User',
      tierName: 'Pro',
      keySource: 'auto',
      gatewayBaseUrl: 'https://code.gooftoken.cloud',
    },
    selection: {
      ids: ['deepseek-v4.1-pro-standard'],
      defaultModel: 'deepseek-v4.1-pro-standard',
      fallback: false,
    },
  }
}

describe('createStateStore', () => {
  it('stores grant, credential and pending login in SecretStorage only', async () => {
    const secrets = new FakeSecrets()
    const memento = new FakeMemento()
    const store = createStateStore(secrets, memento)
    const state = fullState()
    await store.write(state)

    expect([...secrets.values.keys()].sort()).toEqual(Object.values(SECRET_KEYS).sort())
    expect(secrets.values.get(SECRET_KEYS.credential)).toContain('sk-secret-key')
    expect(JSON.parse(secrets.values.get(SECRET_KEYS.grant)!).accessToken).toBe('access-token')

    expect([...memento.values.keys()].sort()).toEqual([MEMENTO_KEYS.account, MEMENTO_KEYS.selection].sort())
    expect(JSON.stringify([...memento.values.values()])).not.toContain('sk-secret-key')
    expect(JSON.stringify([...memento.values.values()])).not.toContain('access-token')
  })

  it('round-trips the full state and clears everything', async () => {
    const secrets = new FakeSecrets()
    const memento = new FakeMemento()
    const store = createStateStore(secrets, memento)
    const state = fullState()
    await store.write(state)
    expect(await store.read()).toEqual(state)

    await store.write({ version: 1, account: state.account })
    const after = await store.read()
    expect(after.version).toBe(1)
    expect(after.grant).toBeUndefined()
    expect(after.credential).toBeUndefined()
    expect(after.pendingLogin).toBeUndefined()
    expect(after.selection).toBeUndefined()
    expect(after.account).toEqual(state.account)

    await store.clear()
    expect(await store.read()).toEqual({ version: 1 })
    expect(secrets.values.size).toBe(0)
    expect(memento.values.size).toBe(0)
  })

  it('ignores corrupt JSON and malformed entries', async () => {
    const secrets = new FakeSecrets()
    const memento = new FakeMemento()
    secrets.values.set(SECRET_KEYS.grant, '{broken')
    secrets.values.set(SECRET_KEYS.credential, JSON.stringify({ source: 'auto' }))
    secrets.values.set(SECRET_KEYS.pendingLogin, JSON.stringify({ deviceCode: 'd' }))
    memento.values.set(MEMENTO_KEYS.account, 'not-an-object')
    memento.values.set(MEMENTO_KEYS.selection, { ids: [], defaultModel: 'x' })
    const state = await createStateStore(secrets, memento).read()
    expect(state).toEqual({ version: 1 })
  })

  it('serializes overlapping writes', async () => {
    const secrets = new FakeSecrets()
    const memento = new FakeMemento()
    const store = createStateStore(secrets, memento)
    const first = { ...fullState(), selection: { ids: ['a'], defaultModel: 'a' } }
    const second = { ...fullState(), selection: { ids: ['b'], defaultModel: 'b' } }
    await Promise.all([store.write(first), store.write(second)])
    expect((await store.read()).selection?.ids).toEqual(['b'])
  })
})

describe('usage cache', () => {
  const usage: GatewayUsage = {
    mode: 'subscription',
    valid: true,
    planName: 'Pro',
    unit: 'CNY',
    tier: {
      tierCode: 'pro',
      tierName: 'Pro',
      tierRank: 1,
      fiveHourEnabled: true,
      weeklyEnabled: true,
      monthlyEnabled: true,
      quota5hCny: 10,
      quotaWeeklyCny: 100,
      weeklyUsedCny: 20,
      quotaMonthlyCny: 300,
      monthlyUsedCny: 30,
      quotaRemainingCny: 10,
      quotaWindowStart: '',
      quotaWindowEnd: '',
      weeklyWindowStart: '',
      weeklyWindowEnd: '',
      expiresAt: '',
    },
    observedAt: 1_700_000_000_000,
  }

  it('round-trips and clears the cached usage', async () => {
    const memento = new FakeMemento()
    expect(readUsageCache(memento)).toBeUndefined()
    await writeUsageCache(memento, usage, 123)
    expect(readUsageCache(memento)).toEqual({ usage, at: 123 })
    expect(memento.values.has(MEMENTO_KEYS.usageCache)).toBe(true)
    await clearUsageCache(memento)
    expect(readUsageCache(memento)).toBeUndefined()
    expect(memento.values.has(MEMENTO_KEYS.usageCache)).toBe(false)
  })

  it('ignores malformed cache entries', () => {
    const memento = new FakeMemento()
    memento.values.set(MEMENTO_KEYS.usageCache, { usage: 'nope', at: 1 })
    expect(readUsageCache(memento)).toBeUndefined()
    memento.values.set(MEMENTO_KEYS.usageCache, { usage: {}, at: 'today' })
    expect(readUsageCache(memento)).toBeUndefined()
  })
})
