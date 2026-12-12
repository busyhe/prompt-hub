import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { PromptFilters } from '@/lib/prompts/search'
import type { PromptItem } from '@/lib/prompts/types'
import { PromptWall } from './prompt-wall'
import { MediaPreview } from './media-preview'

vi.mock('@tanstack/react-router', () => ({
  Link: (props: { 'aria-label': string; params: { id: string } }) => (
    <a href={'/p/' + props.params.id} aria-label={props['aria-label']} />
  ),
}))

const items: PromptItem[] = Array.from({ length: 30 }, (_, index) => ({
  id: String(index),
  title: '卡片 ' + index,
  type: 'text',
  tags: [index % 2 ? '设计' : '写作'],
  model: index % 3 ? 'First' : 'Second',
  media: [],
  createdAt: '',
  prompt: 'line one\n\nitem ' + index,
}))

function Wall() {
  const [filters, setFilters] = useState<PromptFilters>({})
  return <PromptWall items={items} filters={filters} onChange={setFilters} />
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('searches unopened cards and resets expansion when filters change', () => {
  render(<Wall />)
  expect(screen.getAllByRole('link')).toHaveLength(24)
  const q = screen.getByRole('textbox', { name: '搜索 Prompt' })
  fireEvent.change(q, { target: { value: 'item 29' } })
  expect(screen.getAllByRole('link')).toHaveLength(1)
  expect(screen.getByRole('link', { name: '卡片 29' }).getAttribute('href')).toBe('/p/29')
  fireEvent.keyDown(q, { key: 'Escape' })
  fireEvent.click(screen.getByRole('button', { name: '加载更多' }))
  expect(screen.getAllByRole('link')).toHaveLength(30)
  fireEvent.change(screen.getByRole('combobox', { name: '按标签筛选' }), { target: { value: '写作' } })
  fireEvent.change(screen.getByRole('combobox', { name: '按模型筛选' }), { target: { value: 'Second' } })
  expect(screen.getAllByRole('link')).toHaveLength(5)
  fireEvent.click(screen.getByRole('button', { name: '清除筛选条件' }))
  expect(screen.getAllByRole('link')).toHaveLength(24)
})

it('distinguishes an empty collection from a search without matches', () => {
  const { rerender } = render(<PromptWall items={[]} filters={{}} onChange={() => {}} />)
  expect(screen.getByText('还没有已发布的 Prompt')).toBeTruthy()
  rerender(<PromptWall items={items} filters={{ q: 'absent' }} onChange={() => {}} />)
  expect(screen.getByText('没有找到匹配的 Prompt')).toBeTruthy()
})

it('defers playback until requested and offers a touch target', () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  const { container } = render(<MediaPreview item={{ ...items[0]!, type: 'video', media: [{ url: '/demo.mp4' }] }} />)
  const video = container.querySelector('video')!
  expect(video.preload).toBe('none')
  expect(play).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: /播放视频/ }))
  expect(play).toHaveBeenCalledOnce()
  fireEvent.playing(video)
  expect(video.controls).toBe(true)
  fireEvent.error(video)
  expect(screen.getByRole('status').textContent).toContain('预览加载失败')
})

it('treats an image in a mixed video collection as an image and skips malformed links', () => {
  const item = { ...items[0]!, media: [{ url: '/cover.jpg?version=1' }] }
  const { rerender } = render(<MediaPreview item={{ ...item, type: 'video' }} />)
  expect(screen.getByRole('img')).toBeTruthy()
  rerender(<MediaPreview item={{ ...item, type: 'webpage', link: 'invalid' }} />)
  fireEvent.error(screen.getByRole('img'))
  expect(screen.getByRole('status')).toBeTruthy()
})
