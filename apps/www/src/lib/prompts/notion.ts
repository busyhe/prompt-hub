import { Client, type PageObjectResponse } from '@notionhq/client'
import { mockPrompts } from './mock'
import { webUrl } from './media'
import { isPromptType, type PromptItem, type PromptMedia } from './types'

const token = process.env.NOTION_TOKEN
const databaseId = process.env.NOTION_DATABASE_ID
const notion = token && databaseId ? new Client({ auth: token }) : null
const useExamples = !token && !databaseId && process.env.NODE_ENV !== 'production'

type PromptList = { items: PromptItem[]; source: 'notion' | 'mock' | 'unavailable' }
type Props = PageObjectResponse['properties']

let sourceId: Promise<string> | undefined
let pendingList: Promise<PromptList> | undefined

// Only the configured data source ID is retained. Do not cache prompt contents
// or temporary file URLs after the last concurrent request completes.
function getSourceId(client: Client) {
  if (!databaseId) throw new Error('Missing database configuration')
  sourceId ??= client.databases
    .retrieve({ database_id: databaseId })
    .then((db) => {
      const id = 'data_sources' in db && db.data_sources[0]?.id
      if (!id) throw new Error('No accessible prompt source')
      return id
    })
    .catch((error: unknown) => {
      sourceId = undefined
      throw error
    })
  return sourceId
}

function normalizedId(id: string) {
  return id.replace(/-/g, '').toLowerCase()
}

function belongsToSource(page: PageObjectResponse, source: string) {
  const parent = page.parent
  if (parent?.type === 'data_source_id') return normalizedId(parent.data_source_id) === normalizedId(source)
  // Older API responses identify the parent database directly.
  return parent?.type === 'database_id' && !!databaseId && normalizedId(parent.database_id) === normalizedId(databaseId)
}

function plainText(parts: { plain_text: string }[]) {
  return parts.map((part) => part.plain_text).join('')
}

function getText(props: Props, ...names: string[]) {
  for (const name of names) {
    const prop = props[name]
    if (prop?.type === 'rich_text') return plainText(prop.rich_text)
    if (prop?.type === 'title') return plainText(prop.title)
    if (prop?.type === 'url') return prop.url ?? ''
    if (prop?.type === 'select') return prop.select?.name ?? ''
  }
  return ''
}

function getSelect(props: Props, ...names: string[]) {
  for (const name of names) {
    const prop = props[name]
    if (prop?.type === 'select') return prop.select?.name ?? ''
  }
  return ''
}

function getTags(props: Props) {
  for (const name of ['Tags', 'tags', '标签']) {
    const prop = props[name]
    if (prop?.type === 'multi_select') return prop.multi_select.map((tag) => tag.name)
  }
  return []
}

function getFiles(props: Props): PromptMedia[] {
  for (const name of ['Media', 'media', '媒体', '示例']) {
    const prop = props[name]
    if (prop?.type !== 'files') continue
    return prop.files.flatMap((file) => {
      const url = webUrl(file.type === 'external' ? file.external?.url : file.type === 'file' ? file.file?.url : null)
      return url ? [{ name: file.name, url: url.href }] : []
    })
  }
  return []
}

function getLink(props: Props) {
  for (const name of ['Link', 'link', 'URL', '链接']) {
    const prop = props[name]
    if (prop?.type === 'url' && prop.url) return webUrl(prop.url)?.href
  }
}

function pageToPrompt(page: PageObjectResponse, source: string): PromptItem | null {
  if (page.in_trash || page.archived || page.is_archived || !belongsToSource(page, source)) return null
  const props = page.properties
  const published = props.Published ?? props.published ?? props['发布']
  if (published && (published.type !== 'checkbox' || !published.checkbox)) return null

  const titleProp = Object.values(props).find((prop) => prop.type === 'title')
  const title = titleProp ? plainText(titleProp.title) : ''
  const prompt = getText(props, 'Prompt', 'prompt', '提示词')
  if (!title.trim() || !prompt.trim()) return null

  const rawType = getSelect(props, 'Type', 'type', '类型').toLowerCase()
  return {
    id: page.id,
    title,
    type: isPromptType(rawType) ? rawType : 'text',
    prompt,
    description: getText(props, 'Description', 'description', '描述') || undefined,
    tags: getTags(props),
    model: getSelect(props, 'Model', 'model', '模型') || undefined,
    media: getFiles(props),
    link: getLink(props),
    createdAt: page.created_time,
  }
}

async function loadPrompts(client: Client): Promise<PromptList> {
  try {
    const source = await getSourceId(client)
    const items: PromptItem[] = []
    const seen = new Set<string>()
    let cursor: string | undefined

    do {
      const res = await client.dataSources.query({
        data_source_id: source,
        start_cursor: cursor,
        page_size: 100,
        sorts: [{ timestamp: 'created_time', direction: 'descending' }],
      })
      for (const page of res.results) {
        if (page.object !== 'page' || !('properties' in page)) continue
        const item = pageToPrompt(page, source)
        if (item) items.push(item)
      }
      if (res.request_status?.type === 'incomplete') throw new Error('Incomplete prompt list')
      if (!res.has_more) break
      if (!res.next_cursor || seen.has(res.next_cursor)) throw new Error('Invalid prompt cursor')
      cursor = res.next_cursor
      seen.add(cursor)
    } while (cursor)

    return { items, source: 'notion' }
  } catch (err) {
    console.error('[notion] fetch failed', err)
    return { items: [], source: 'unavailable' }
  }
}

export async function fetchPrompts(): Promise<PromptList> {
  if (!notion) return useExamples ? { items: mockPrompts, source: 'mock' } : { items: [], source: 'unavailable' }
  pendingList ??= loadPrompts(notion).finally(() => {
    pendingList = undefined
  })
  return pendingList
}

export async function fetchPromptById(id: string): Promise<PromptItem | null> {
  if (useExamples) return mockPrompts.find((item) => item.id === id) ?? null
  if (!notion) throw new Error('Prompt source unavailable')
  if (!/^(?:[a-f\d]{32}|[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12})$/i.test(id)) return null

  try {
    const source = await getSourceId(notion)
    const page = await notion.pages.retrieve({ page_id: id }).catch((err: unknown) => {
      if (err && typeof err === 'object' && 'code' in err && err.code === 'object_not_found') return null
      throw err
    })
    if (!page || !('properties' in page)) return null
    return pageToPrompt(page, source)
  } catch (err) {
    console.error('[notion] page fetch failed', err)
    throw new Error('Prompt source unavailable')
  }
}
