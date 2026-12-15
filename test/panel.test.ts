import { describe, expect, it } from 'vitest'

import type { GatewayModel, StatusSnapshot } from '../../gooftoken-harness-core/src/index.js'

import { buildPanelHtml } from '../src/panelHtml.js'
import { buildPanelState } from '../src/panelState.js'
import type { PanelStateInput } from '../src/protocol.js'

const catalog: GatewayModel[] = [
  {
    id: 'deepseek-v4.1-pro-standard',
    baseModel: 'deepseek-v4.1-pro',
    grade: 2,
    gradeSuffix: '-standard',
    displayName: 'DeepSeek V4.1 Pro',
    vendor: 'deepseek',
  },
  {
    id: 'claude-sonnet-5-standard',
    baseModel: 'claude-sonnet-5',
    grade: 2,
    gradeSuffix: '-standard',
    displayName: 'Claude Sonnet 5',
    vendor: 'anthropic',
  },
]

function baseInput(): PanelStateInput {
  const status: StatusSnapshot = {
    harness: 'vscode-copilot',
    loggedIn: true,
    loginPending: false,
    loginExpiresAt: 0,
    account: { name: 'Goof User', email: 'user@example.com', tierName: 'Pro', keySource: 'auto' },
    credential: { source: 'auto', keyName: 'dsh-gooftoken-plugin', gatewayBaseUrl: 'https://code.gooftoken.cloud' },
    selection: { ids: ['deepseek-v4.1-pro-standard'], defaultModel: 'deepseek-v4.1-pro-standard' },
  }
  return {
    version: '0.1.0',
    status,
    catalog,
    gatewayBaseUrl: 'https://code.gooftoken.cloud',
    now: 1_700_000_000_000,
  }
}

describe('buildPanelState', () => {
  it('formats account, usage and catalog options for the webview', () => {
    const input = baseInput()
    input.usage = {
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
      observedAt: 1_700_000_001_000,
    }
    const state = buildPanelState(input)
    expect(state).toMatchObject({
      version: '0.1.0',
      loggedIn: true,
      hasAuth: true,
      loginPending: false,
      usageSummary: 'GoofToken Pro · 周 20% · 月 10% · 5h ¥10.00',
      usageObservedAt: 1_700_000_001_000,
      hasCatalog: true,
      gatewayBaseUrl: 'https://code.gooftoken.cloud',
    })
    expect(state.accountLines).toEqual([
      '账号：Goof User',
      '邮箱：user@example.com',
      '档位：Pro',
    ])
    expect(state.usageLines[0]).toBe('GoofToken 额度 · Pro')
    expect(state.catalog).toHaveLength(2)
    expect(state.catalog[0]).toMatchObject({ selected: true, isDefault: true })
    expect(state.catalog[1]).toMatchObject({ selected: false })
    expect(state.credential).toEqual({
      source: 'auto',
      keyName: 'dsh-gooftoken-plugin',
      gatewayBaseUrl: 'https://code.gooftoken.cloud',
    })
  })

  it('handles logged-out and manual-key states, errors and pending logins', () => {
    const input = baseInput()
    input.status = {
      harness: 'vscode-copilot',
      loggedIn: false,
      loginPending: true,
      loginExpiresAt: input.now! + 60_000,
      credential: { source: 'manual', gatewayBaseUrl: 'https://code.gooftoken.cloud' },
    }
    input.pendingLogin = {
      userCode: 'ABCD-EFGH',
      authorizationUrl: 'https://www.gooftoken.cloud/oidc/device',
      expiresAt: input.now! + 60_000,
    }
    input.catalog = null
    input.error = '需要手动配置'
    const state = buildPanelState(input)
    expect(state).toMatchObject({
      loggedIn: false,
      hasAuth: true,
      loginPending: true,
      hasCatalog: false,
      catalog: [],
      error: '需要手动配置',
      usageLines: [],
    })
    expect(state.login).toEqual({
      userCode: 'ABCD-EFGH',
      authorizationUrl: 'https://www.gooftoken.cloud/oidc/device',
      expiresAt: input.now! + 60_000,
    })
    expect(state.accountLines).toEqual([])
  })

  it('drops expired login challenges', () => {
    const input = baseInput()
    input.status = {
      harness: 'vscode-copilot',
      loggedIn: false,
      loginPending: false,
      loginExpiresAt: 0,
    }
    input.pendingLogin = {
      userCode: 'OLD',
      authorizationUrl: 'https://www.gooftoken.cloud/oidc/device',
      expiresAt: input.now! - 1,
    }
    const state = buildPanelState(input)
    expect(state.loginPending).toBe(false)
    expect(state.login).toBeUndefined()
    expect(state.hasAuth).toBe(false)
    expect(state.usageSummary).toBe('GoofToken')
  })
})

describe('buildPanelHtml', () => {
  it('embeds a nonce CSP and the media icon', () => {
    const html = buildPanelHtml({
      cspSource: 'https://file+.vscode-resource.vscode-cdn.net',
      iconUri: 'https://file+.vscode-resource.vscode-cdn.net/media/icon.svg',
      nonce: 'abc123',
    })
    expect(html).toContain("default-src 'none'")
    expect(html).toContain("script-src 'nonce-abc123'")
    expect(html).toContain("img-src https://file+.vscode-resource.vscode-cdn.net data:")
    expect(html).toContain('<script nonce="abc123">')
    expect(html).toContain('src="https://file+.vscode-resource.vscode-cdn.net/media/icon.svg"')
    expect(html).not.toContain('unsafe-eval')
    expect(html).toContain('id="models-body"')
    expect(html).toContain('id="manual-key-input"')
  })

  it('escapes interpolated attributes', () => {
    const html = buildPanelHtml({
      cspSource: 'https://x.test"><script>alert(1)</script>',
      iconUri: 'https://x.test/a.svg" onerror="alert(1)',
      nonce: 'n<1>',
    })
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).not.toContain('onerror="alert(1)"')
    expect(html).toContain('&quot;')
  })
})
