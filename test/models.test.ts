import { describe, expect, it } from 'vitest'

import { defaultModelSelection, type GatewayModel } from '../../gooftoken-harness-core/src/index.js'

import {
  buildCatalogOptions,
  isImageModel,
  modelDisplayLabel,
  normalizeSelection,
  recommendedSelection,
  selectedCatalogModels,
  toChatModelInformation,
} from '../src/models.js'

const catalog: GatewayModel[] = [
  {
    id: 'deepseek-v4.1-pro-standard',
    baseModel: 'deepseek-v4.1-pro',
    grade: 2,
    gradeSuffix: '-standard',
    displayName: 'DeepSeek V4.1 Pro',
    vendor: 'deepseek',
    modalities: { input: ['text', 'image'] },
    contextWindow: 128_000,
    maxOutputTokens: 16_000,
  },
  {
    id: 'deepseek-v4.1-pro-lite',
    baseModel: 'deepseek-v4.1-pro',
    grade: 1,
    gradeSuffix: '-lite',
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
    capabilities: { supports_vision: true },
  },
  {
    id: 'claude-sonnet-5-lite',
    baseModel: 'claude-sonnet-5',
    grade: 1,
    gradeSuffix: '-lite',
    displayName: 'Claude Sonnet 5',
    vendor: 'anthropic',
  },
]

describe('toChatModelInformation', () => {
  it('maps a catalog row to VS Code model metadata', () => {
    const info = toChatModelInformation(catalog[0]!)
    expect(info).toMatchObject({
      id: 'deepseek-v4.1-pro-standard',
      name: 'DeepSeek V4.1 Pro · 档位 2（standard）',
      family: 'deepseek-v4.1-pro',
      version: 'deepseek-v4.1-pro-standard',
      detail: 'deepseek-v4.1-pro · deepseek · 图片输入',
      maxInputTokens: 128_000,
      maxOutputTokens: 16_000,
      capabilities: { imageInput: true, toolCalling: true },
    })
    expect(info.tooltip).toContain('调用 ID：deepseek-v4.1-pro-standard')
    expect(info.tooltip).toContain('支持图片输入')
  })

  it('uses conservative defaults when the catalog has no context metadata', () => {
    const info = toChatModelInformation(catalog[1]!)
    expect(info.name).toBe('DeepSeek V4.1 Pro · 档位 1（lite）')
    expect(info.maxInputTokens).toBe(200_000)
    expect(info.maxOutputTokens).toBe(64_000)
    expect(info.capabilities).toEqual({ imageInput: false, toolCalling: true })
    expect(info.tooltip).toContain('仅文本输入')
  })

  it('derives image input from capabilities and disables tool calling for image models', () => {
    expect(toChatModelInformation(catalog[2]!).capabilities.imageInput).toBe(true)
    const imageModel: GatewayModel = {
      id: 'gpt-image-1',
      baseModel: 'gpt-image-1',
      grade: 0,
      gradeSuffix: '',
      displayName: 'GPT Image',
      vendor: 'openai',
    }
    expect(isImageModel('gpt-image-1')).toBe(true)
    expect(isImageModel('grok-imagine-image-v2')).toBe(true)
    expect(isImageModel('deepseek-v4.1-pro')).toBe(false)
    const info = toChatModelInformation(imageModel)
    expect(info.capabilities).toEqual({ imageInput: false, toolCalling: false })
    expect(info.name).toBe('GPT Image')
    expect(info.family).toBe('gpt-image-1')
  })

  it('avoids duplicating a suffix already present in the display name', () => {
    const model: GatewayModel = {
      id: 'm-standard',
      baseModel: 'm',
      grade: 2,
      gradeSuffix: '-standard',
      displayName: 'Model Standard',
      vendor: '',
    }
    expect(modelDisplayLabel(model)).toBe('Model Standard · 档位 2')
    expect(toChatModelInformation(model).detail).toBe('m')
  })
})

describe('selection helpers', () => {
  it('returns recommended grade-2 models by default', () => {
    const recommended = recommendedSelection(catalog)
    expect(recommended).toEqual(defaultModelSelection(catalog))
    expect(recommended.ids).toEqual(['deepseek-v4.1-pro-standard', 'claude-sonnet-5-standard'])
    expect(recommended.defaultModel).toBe('deepseek-v4.1-pro-standard')
  })

  it('filters the catalog to selected ids preserving catalog order', () => {
    const chosen = selectedCatalogModels(catalog, {
      ids: ['claude-sonnet-5-lite', 'deepseek-v4.1-pro-standard'],
      defaultModel: 'claude-sonnet-5-lite',
    })
    expect(chosen.map(model => model.id)).toEqual(['deepseek-v4.1-pro-standard', 'claude-sonnet-5-lite'])
  })

  it('falls back to recommended selection when stored ids are missing or unknown', () => {
    expect(selectedCatalogModels(catalog, undefined).map(model => model.id)).toEqual([
      'deepseek-v4.1-pro-standard',
      'claude-sonnet-5-standard',
    ])
    expect(selectedCatalogModels(catalog, { ids: ['gone'], defaultModel: 'gone' }).map(model => model.id)).toEqual([
      'deepseek-v4.1-pro-standard',
      'claude-sonnet-5-standard',
    ])
  })

  it('validates explicit selections and respects the preferred default', () => {
    const normalized = normalizeSelection(
      catalog,
      ['claude-sonnet-5-standard', 'deepseek-v4.1-pro-lite', 'deepseek-v4.1-pro-standard'],
      'claude-sonnet-5-standard',
    )
    expect(normalized).toEqual({
      ids: ['deepseek-v4.1-pro-standard', 'deepseek-v4.1-pro-lite', 'claude-sonnet-5-standard'],
      defaultModel: 'claude-sonnet-5-standard',
    })
    expect(() => normalizeSelection(catalog, [])).toThrow('至少选择一个')
    expect(() => normalizeSelection(catalog, ['unknown-model'])).toThrow('至少选择一个')
  })

  it('builds panel options with group labels and selection flags', () => {
    const options = buildCatalogOptions(catalog, {
      ids: ['deepseek-v4.1-pro-standard', 'claude-sonnet-5-standard'],
      defaultModel: 'deepseek-v4.1-pro-standard',
    })
    expect(options).toHaveLength(4)
    expect(options[0]).toMatchObject({
      id: 'deepseek-v4.1-pro-standard',
      label: 'DeepSeek V4.1 Pro · 档位 2（standard）',
      groupLabel: 'DeepSeek V4.1 Pro · deepseek-v4.1-pro',
      selected: true,
      isDefault: true,
      imageInput: true,
    })
    expect(options[1]).toMatchObject({ selected: false, isDefault: false })
    expect(options[2]).toMatchObject({ selected: true, isDefault: false, imageInput: true })
    expect(options[3]).toMatchObject({ selected: false, isDefault: false })
  })
})
