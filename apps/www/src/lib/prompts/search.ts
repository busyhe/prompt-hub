import { isPromptType, PROMPT_TYPE_LABELS, type PromptItem, type PromptType } from './types'

export const PAGE_SIZE = 24

export interface PromptFilters {
  q?: string
  type?: PromptType
  tag?: string
  model?: string
  shown?: number
}

export function readFilters(search: Record<string, unknown>): PromptFilters {
  const result: PromptFilters = {}
  if (typeof search.q === 'string' && search.q) result.q = search.q.slice(0, 200)
  if (typeof search.type === 'string' && isPromptType(search.type)) result.type = search.type
  if (typeof search.tag === 'string' && search.tag) result.tag = search.tag
  if (typeof search.model === 'string' && search.model) result.model = search.model
  if (typeof search.shown === 'number' && Number.isSafeInteger(search.shown) && search.shown > PAGE_SIZE) {
    result.shown = search.shown
  }
  return result
}

export function buildPromptIndex(items: PromptItem[]) {
  const tags = new Set<string>()
  const models = new Set<string>()
  const counts = new Map<PromptType, number>()
  const rows = items.map((item) => {
    if (item.model) models.add(item.model)
    for (const tag of item.tags) tags.add(tag)
    counts.set(item.type, (counts.get(item.type) ?? 0) + 1)
    const text = [
      item.title,
      item.prompt,
      item.description,
      item.model,
      item.type,
      PROMPT_TYPE_LABELS[item.type],
      ...item.tags,
    ]
      .join('\n')
      .toLowerCase()
    return { item, text }
  })
  return { rows, counts, tags: [...tags].sort(), models: [...models].sort() }
}

export function filterPrompts(index: ReturnType<typeof buildPromptIndex>, { q, type, tag, model }: PromptFilters) {
  const words = q?.toLowerCase().split(/\s+/).filter(Boolean) ?? []
  return index.rows
    .filter(
      ({ item, text }) =>
        (!type || type === item.type) &&
        (!tag || item.tags.includes(tag)) &&
        (!model || item.model === model) &&
        words.every((word) => text.includes(word)),
    )
    .map(({ item }) => item)
}
