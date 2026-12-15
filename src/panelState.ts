/** Pure panel-state builder shared by the controller and tests. */
import { compactStatusLine, formatAccount, formatUsage } from '../../gooftoken-harness-core/src/index.js'

import { buildCatalogOptions } from './models.js'
import type { PanelState, PanelStateInput } from './protocol.js'

function credentialOf(input: PanelStateInput): PanelState['credential'] {
  const credential = input.status.credential
  if (!credential) return undefined
  const result: NonNullable<PanelState['credential']> = {
    source: credential.source,
    gatewayBaseUrl: credential.gatewayBaseUrl,
  }
  if (credential.keyName) result.keyName = credential.keyName
  return result
}

export function buildPanelState(input: PanelStateInput): PanelState {
  const now = input.now ?? Date.now()
  const pending = input.pendingLogin && input.pendingLogin.expiresAt > now
    ? {
        userCode: input.pendingLogin.userCode,
        authorizationUrl: input.pendingLogin.authorizationUrl,
        expiresAt: input.pendingLogin.expiresAt,
      }
    : undefined

  const state: PanelState = {
    version: input.version,
    loggedIn: input.status.loggedIn,
    hasAuth: input.status.loggedIn || Boolean(input.status.credential),
    loginPending: Boolean(pending),
    accountLines: formatAccount(input.status.account),
    usageLines: input.usage ? formatUsage(input.usage, now) : [],
    usageSummary: compactStatusLine(input.usage, input.status.account),
    catalog: input.catalog ? buildCatalogOptions(input.catalog, input.status.selection) : [],
    hasCatalog: Array.isArray(input.catalog) && input.catalog.length > 0,
    gatewayBaseUrl: input.gatewayBaseUrl,
  }
  if (pending) state.login = pending
  if (input.status.account) state.account = input.status.account
  const credential = credentialOf(input)
  if (credential) state.credential = credential
  if (input.usage) state.usageObservedAt = input.usage.observedAt
  if (input.status.selection) state.selection = input.status.selection
  if (input.error) state.error = input.error
  return state
}
