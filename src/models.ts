/** GoofToken catalog → VS Code language model metadata and selection helpers. */
import type { LanguageModelChatInformation } from 'vscode'

import {
  defaultModelSelection,
  groupModels,
  modelContextWindow,
  modelInput,
  modelMaxOutputTokens,
  modelOptionLabel,
  selectionFromIds,
  type GatewayModel,
  type ModelSelection,
} from '../../gooftoken-harness-core/src/index.js'

export function isImageModel(baseModel: string): boolean {
  const base = baseModel.trim().toLowerCase()
  return base.startsWith('gpt-image-') || base.startsWith('grok-imagine-image') || base.endsWith('-image')
}

export function supportsImageInput(model: GatewayModel): boolean {
  return modelInput(model)?.includes('image') ?? false
}

export function modelDisplayLabel(model: GatewayModel): string {
  const display = model.displayName.trim() || model.baseModel || model.id
  const suffix = model.gradeSuffix.trim().replace(/^[-_\s]+/, '')
  const hasSuffix = suffix.length > 0 && display.toLowerCase().endsWith(suffix.toLowerCase())
  const grade = model.grade > 0
    ? `档位 ${model.grade}${suffix.length > 0 && !hasSuffix ? `（${suffix}）` : ''}`
    : hasSuffix
      ? ''
      : suffix
  return grade ? `${display} · ${grade}` : display
}

export function modelDetail(model: GatewayModel): string {
  const parts = [model.baseModel || model.id]
  if (model.vendor) parts.push(model.vendor)
  if (supportsImageInput(model)) parts.push('图片输入')
  return parts.join(' · ')
}

export function modelTooltip(model: GatewayModel): string {
  const contextWindow = modelContextWindow(model)
  const maxOutput = modelMaxOutputTokens(model)
  return [
    modelDisplayLabel(model),
    `调用 ID：${model.id}`,
    `基础模型：${model.baseModel || model.id}`,
    `上下文 ${contextWindow.toLocaleString('en-US')} tokens，最大输出 ${maxOutput.toLocaleString('en-US')} tokens`,
    supportsImageInput(model) ? '支持图片输入' : '仅文本输入',
  ].join('\n')
}

export function toChatModelInformation(model: GatewayModel): LanguageModelChatInformation {
  const base = model.baseModel || model.id
  return {
    id: model.id,
    name: modelDisplayLabel(model),
    family: base,
    version: model.id,
    detail: modelDetail(model),
    tooltip: modelTooltip(model),
    maxInputTokens: modelContextWindow(model),
    maxOutputTokens: modelMaxOutputTokens(model),
    capabilities: {
      imageInput: supportsImageInput(model),
      toolCalling: !isImageModel(base),
    },
  }
}

export function selectedCatalogModels(
  catalog: readonly GatewayModel[],
  selection: ModelSelection | undefined,
): GatewayModel[] {
  if (catalog.length === 0) return []
  const ids = selection?.ids ?? []
  if (ids.length > 0) {
    const wanted = new Set(ids)
    const chosen = catalog.filter(model => wanted.has(model.id))
    if (chosen.length > 0) return chosen
  }
  const recommended = defaultModelSelection(catalog, selection?.defaultModel ?? '')
  const wanted = new Set(recommended.ids)
  return catalog.filter(model => wanted.has(model.id))
}

export function normalizeSelection(
  catalog: readonly GatewayModel[],
  ids: readonly string[],
  preferred = '',
): ModelSelection {
  const found = selectionFromIds(catalog, ids, preferred)
  if (!found) throw new Error('请至少选择一个当前目录中的模型。')
  return { ...found }
}

export function recommendedSelection(catalog: readonly GatewayModel[], preferred = ''): ModelSelection {
  const found = defaultModelSelection(catalog, preferred)
  if (found.ids.length === 0) throw new Error('GoofToken 模型目录为空。')
  return { ...found }
}

export interface CatalogOption {
  id: string
  baseModel: string
  displayName: string
  vendor: string
  grade: number
  gradeSuffix: string
  label: string
  groupLabel: string
  selected: boolean
  isDefault: boolean
  imageInput: boolean
}

export function buildCatalogOptions(
  catalog: readonly GatewayModel[],
  selection: ModelSelection | undefined,
): CatalogOption[] {
  const selected = new Set(selection?.ids ?? [])
  const defaultModel = selection?.defaultModel ?? ''
  const groupLabels = new Map(groupModels(catalog).map(group => [group.baseModel, modelOptionLabel(group)]))
  return catalog.map(model => ({
    id: model.id,
    baseModel: model.baseModel,
    displayName: model.displayName,
    vendor: model.vendor,
    grade: model.grade,
    gradeSuffix: model.gradeSuffix,
    label: modelDisplayLabel(model),
    groupLabel: groupLabels.get(model.baseModel) ?? model.baseModel,
    selected: selected.has(model.id),
    isDefault: defaultModel === model.id,
    imageInput: supportsImageInput(model),
  }))
}
