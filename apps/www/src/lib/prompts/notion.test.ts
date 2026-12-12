import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ query: vi.fn(), retrieve: vi.fn(), page: vi.fn() }))
vi.mock('@notionhq/client', () => ({
  Client: vi.fn(function () {
    return { databases: { retrieve: api.retrieve }, dataSources: { query: api.query }, pages: { retrieve: api.page } }
  }),
}))

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  vi.stubEnv('NOTION_TOKEN', 'test-only')
  vi.stubEnv('NOTION_DATABASE_ID', 'test-db')
  api.retrieve.mockResolvedValue({ data_sources: [{ id: 'test-source' }] })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

function page(published: boolean, xhsStatus: string) {
  return {
    object: 'page',
    id: 'test-page',
    parent: { type: 'data_source_id', data_source_id: 'test-source' },
    created_time: '2026-01-01T08:00:00.000Z',
    properties: {
      Name: { type: 'title', title: [{ plain_text: 'Example' }] },
      Prompt: { type: 'rich_text', rich_text: [{ plain_text: 'Line one\n\nLine two' }] },
      Published: { type: 'checkbox', checkbox: published },
      'XHS Status': { type: 'select', select: { name: xhsStatus } },
    },
  }
}

describe('Notion availability and publication boundaries', () => {
  it('does not replace a failed Notion request with examples', async () => {
    api.query.mockRejectedValue(new Error('Unavailable'))
    expect(await (await import('./notion')).fetchPrompts()).toEqual({ items: [], source: 'unavailable' })
  })
  it('does not show examples when production configuration is absent', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NOTION_TOKEN', '')
    vi.stubEnv('NOTION_DATABASE_ID', '')
    expect((await (await import('./notion')).fetchPrompts()).source).toBe('unavailable')
  })
  it('keeps examples available for an unconfigured development environment', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('NOTION_TOKEN', '')
    vi.stubEnv('NOTION_DATABASE_ID', '')
    expect((await (await import('./notion')).fetchPrompts()).source).toBe('mock')
  })
  it('website visibility is independent of Xiaohongshu status and preserves prompt newlines', async () => {
    api.query.mockResolvedValue({ results: [page(true, 'Generating'), page(false, 'Published')], has_more: false })
    const result = await (await import('./notion')).fetchPrompts()
    expect(result.items).toHaveLength(1)
    expect(result.items[0]?.prompt).toBe('Line one\n\nLine two')
  })
  it('continues pagination and never returns a partial list after failure', async () => {
    api.query
      .mockResolvedValueOnce({ results: [page(true, 'Published')], has_more: true, next_cursor: 'next' })
      .mockRejectedValueOnce(new Error('second page failed'))
    expect(await (await import('./notion')).fetchPrompts()).toEqual({ items: [], source: 'unavailable' })
    expect(api.query).toHaveBeenLastCalledWith(expect.objectContaining({ start_cursor: 'next' }))
  })
})
const publicId = 'aaaa3333-aaaa-4000-8000-000000000004'

describe('Notion list reads', () => {
  it('shares overlapping pagination and releases the result when complete', async () => {
    api.query
      .mockResolvedValueOnce({ results: [page(true, 'Draft')], has_more: true, next_cursor: 'next' })
      .mockResolvedValueOnce({ results: [{ ...page(true, 'Draft'), id: 'second' }], has_more: false })
      .mockResolvedValueOnce({ results: [], has_more: false })
    const { fetchPrompts } = await import('./notion')
    const results = await Promise.all(Array.from({ length: 10 }, () => fetchPrompts()))
    expect(results.every((result) => result.items.length === 2)).toBe(true)
    expect(api.retrieve).toHaveBeenCalledTimes(1)
    expect(api.query).toHaveBeenCalledTimes(2)
    expect(api.query).toHaveBeenLastCalledWith(expect.objectContaining({ start_cursor: 'next' }))
    expect(await fetchPrompts()).toEqual({ items: [], source: 'notion' })
    expect(api.query).toHaveBeenCalledTimes(3)
  })

  it('retries source discovery and list reads after a failure', async () => {
    api.retrieve.mockRejectedValueOnce(new Error('offline'))
    api.query.mockRejectedValueOnce(new Error('retry')).mockResolvedValueOnce({ results: [], has_more: false })
    const { fetchPrompts } = await import('./notion')
    expect((await fetchPrompts()).source).toBe('unavailable')
    expect((await fetchPrompts()).source).toBe('unavailable')
    expect((await fetchPrompts()).source).toBe('notion')
    expect(api.retrieve).toHaveBeenCalledTimes(2)
    expect(api.query).toHaveBeenCalledTimes(2)
  })

  it('refuses to serve a partial or looping cursor response', async () => {
    const data = { results: [page(true, 'Published')], has_more: true, next_cursor: 'repeat' }
    api.query
      .mockResolvedValueOnce(data)
      .mockResolvedValueOnce(data)
      .mockResolvedValueOnce({ ...data, next_cursor: null })
    const { fetchPrompts } = await import('./notion')
    expect(await fetchPrompts()).toEqual({ items: [], source: 'unavailable' })
    expect(await fetchPrompts()).toEqual({ items: [], source: 'unavailable' })
    expect(api.query).toHaveBeenCalledTimes(3)
  })

  it('accepts a schema without Published and drops broken optional URLs', async () => {
    const entry = page(true, 'Draft')
    const properties = {
      Prompt: entry.properties.Prompt,
      Name: entry.properties.Name,
      Link: { type: 'url', url: 'not a link' },
      Media: {
        type: 'files',
        files: [
          { type: 'external', external: { url: 'broken' } },
          { type: 'file', name: 'picture', file: { url: 'https://example.invalid/photo.png?x=1' } },
        ],
      },
    }
    api.query.mockResolvedValueOnce({ results: [{ ...entry, properties }], has_more: false })
    const { items } = await (await import('./notion')).fetchPrompts()
    expect(items).toHaveLength(1)
    expect(items[0]?.link).toBeUndefined()
    expect(items[0]?.media).toEqual([{ name: 'picture', url: 'https://example.invalid/photo.png?x=1' }])
  })
})

describe('shared links', () => {
  it('applies publication, trash and source checks on both routes', async () => {
    const visible = { ...page(true, 'Draft'), id: publicId }
    const hidden = [
      page(false, 'Published'),
      { ...visible, archived: true },
      { ...visible, is_archived: true },
      { ...visible, in_trash: true },
      { ...visible, parent: { type: 'data_source_id', data_source_id: 'other' } },
      { ...visible, parent: { type: 'page_id', page_id: 'unrelated' } },
    ]
    api.query.mockResolvedValueOnce({ results: [visible, ...hidden], has_more: false })
    const { fetchPrompts, fetchPromptById } = await import('./notion')
    const { items } = await fetchPrompts()
    expect(items).toHaveLength(1)
    api.page.mockResolvedValueOnce(visible)
    expect(await fetchPromptById(publicId)).toEqual(items[0])
    for (const entry of hidden) {
      api.page.mockResolvedValueOnce(entry)
      expect(await fetchPromptById(publicId)).toBeNull()
    }
  })

  it('distinguishes missing content from temporary errors, including a missing database', async () => {
    const { fetchPromptById } = await import('./notion')
    expect(await fetchPromptById('invalid')).toBeNull()
    expect(api.page).not.toHaveBeenCalled()
    api.retrieve.mockRejectedValueOnce({ code: 'object_not_found' })
    await expect(fetchPromptById(publicId)).rejects.toThrow('unavailable')
    api.page.mockRejectedValueOnce({ code: 'object_not_found' }).mockRejectedValueOnce({ code: 'service_unavailable' })
    expect(await fetchPromptById(publicId)).toBeNull()
    await expect(fetchPromptById(publicId)).rejects.toThrow('unavailable')
  })
})
