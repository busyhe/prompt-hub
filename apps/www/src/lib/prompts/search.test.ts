import { describe, expect, it } from 'vitest'
import { buildPromptIndex, filterPrompts, readFilters } from './search'
import type { PromptItem } from './types'

const notes: PromptItem[] = [
  {
    id: '1',
    title: '海报',
    type: 'image',
    prompt: 'Clouds\nnight',
    model: 'Model A',
    tags: ['设计'],
    createdAt: '',
    media: [],
  },
  {
    id: '2',
    title: '天空',
    type: 'image',
    prompt: 'Clouds\nday',
    model: 'Model B',
    tags: ['设计'],
    createdAt: '',
    media: [],
  },
  {
    id: '3',
    title: '复盘',
    type: 'text',
    prompt: 'Summary',
    description: 'Night sky',
    tags: ['写作'],
    createdAt: '',
    media: [],
  },
]
const index = buildPromptIndex(notes)

describe('prompt search', () => {
  it('indexes labels, type totals, tags and models once per collection', () => {
    expect(index.tags).toHaveLength(2)
    expect(index.models).toEqual(['Model A', 'Model B'])
    expect(index.counts.get('image')).toBe(2)
    expect(filterPrompts(index, { q: ' 图片  ClOuDs ' })).toEqual(notes.slice(0, 2))
    expect(filterPrompts(index, { q: 'NIGHT' })).toEqual([notes[0], notes[2]])
  })
  it('requires all words and selected facets while preserving the original content', () => {
    const match = filterPrompts(index, { q: 'model   clouds', type: 'image', tag: '设计', model: 'Model B' })
    expect(match).toEqual([notes[1]])
    expect(match[0]?.prompt).toBe('Clouds\nday')
    expect(filterPrompts(index, { q: 'day', type: 'text' })).toEqual([])
    expect(filterPrompts(index, { q: '   ' })).toEqual(notes)
  })
  it('drops invalid URL state and unrelated keys', () => {
    expect(readFilters({ q: ['a'], type: 'unknown', tag: {}, model: null, shown: -50 })).toEqual({})
    expect(readFilters({ q: 'a'.repeat(500) }).q).toHaveLength(200)
    expect(readFilters({ type: 'code', tag: 'review', shown: 48, extra: 'x' })).toEqual({
      type: 'code',
      tag: 'review',
      shown: 48,
    })
  })
})
