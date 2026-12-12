import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CopyPromptButton, ShareButton } from './copy-button'

const text = '保留换行\n\n  second line'
const writeText = vi.fn()
const share = vi.fn()
const legacy = vi.fn()

beforeEach(() => {
  vi.stubGlobal('navigator', { clipboard: { writeText }, share })
  Object.defineProperty(document, 'execCommand', { configurable: true, value: legacy })
})
afterEach(() => {
  cleanup()
  Reflect.deleteProperty(document, 'execCommand')
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

it('copies the exact text with newlines', async () => {
  render(<CopyPromptButton text={text} />)
  fireEvent.click(screen.getByRole('button'))
  expect(await screen.findByText('已复制')).toBeTruthy()
  expect(writeText).toHaveBeenCalledWith(text)
  expect(legacy).not.toHaveBeenCalled()
})

it('shows the original text when both copy methods fail', async () => {
  writeText.mockRejectedValue(new Error('denied'))
  legacy.mockReturnValue(false)
  render(<CopyPromptButton text={text} />)
  fireEvent.click(screen.getByRole('button'))
  const field = (await screen.findByRole('textbox', { name: '待复制内容' })) as HTMLTextAreaElement
  expect(field.value).toBe(text)
  expect(screen.queryByText('已复制')).toBeNull()
  fireEvent.click(screen.getByText('关闭'))
  expect(document.querySelector('textarea')).toBeNull()
})

it('returns without touching the clipboard after share cancellation', async () => {
  share.mockRejectedValue(new DOMException('cancelled', 'AbortError'))
  render(<ShareButton id="p1" title="Title" />)
  await act(async () => {
    fireEvent.click(screen.getByRole('button'))
  })
  expect(share).toHaveBeenCalledTimes(1)
  expect(writeText).not.toHaveBeenCalled()
  expect(legacy).not.toHaveBeenCalled()
})

it('copies only the prompt URL when system sharing is unavailable', async () => {
  share.mockRejectedValue(new Error('unavailable'))
  render(<ShareButton id="p1" title="Title" />)
  fireEvent.click(screen.getByRole('button'))
  expect(await screen.findByText('链接已复制')).toBeTruthy()
  expect(writeText).toHaveBeenCalledWith(window.location.origin + '/p/p1')
})
