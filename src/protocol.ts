/** Data shapes exchanged between the extension and the sidebar webview. */
import type {
  AccountRecord,
  GatewayModel,
  GatewayUsage,
  ModelSelection,
  StatusSnapshot,
} from '../../gooftoken-harness-core/src/index.js'

import type { CatalogOption } from './models.js'

export interface PanelLoginState {
  userCode: string
  authorizationUrl: string
  expiresAt: number
}

export interface PanelState {
  version: string
  loggedIn: boolean
  hasAuth: boolean
  loginPending: boolean
  login?: PanelLoginState
  account?: AccountRecord
  accountLines: string[]
  credential?: { source: 'auto' | 'manual'; keyName?: string; gatewayBaseUrl: string }
  usageLines: string[]
  usageSummary: string
  usageObservedAt?: number
  selection?: ModelSelection
  catalog: CatalogOption[]
  hasCatalog: boolean
  error?: string
  gatewayBaseUrl: string
}

export interface PanelStateInput {
  version: string
  status: StatusSnapshot
  pendingLogin?: { userCode: string; authorizationUrl: string; expiresAt: number }
  usage?: GatewayUsage
  catalog?: readonly GatewayModel[] | null
  error?: string
  gatewayBaseUrl: string
  now?: number
}
