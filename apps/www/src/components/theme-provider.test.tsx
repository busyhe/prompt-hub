import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ThemeProvider, useTheme } from './theme-provider'

function Toggle() {
  const { setTheme, resolvedTheme } = useTheme()
  return <button onClick={() => setTheme('light')}>{resolvedTheme}</button>
}

let dark = false
const changes = new EventTarget()
beforeEach(() => {
  dark = false
  vi.stubGlobal('matchMedia', () => ({
    matches: dark,
    addEventListener: changes.addEventListener.bind(changes),
    removeEventListener: changes.removeEventListener.bind(changes),
  }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.documentElement.className = ''
})

it('follows the OS until an explicit preference is saved', () => {
  let value: string | null = null
  const storage = {
    getItem: () => value,
    setItem: vi.fn((_key: string, next: string) => {
      value = next
    }),
  }
  vi.stubGlobal('localStorage', storage)
  render(
    <ThemeProvider>
      <Toggle />
    </ThemeProvider>,
  )
  expect(document.documentElement.classList.contains('light')).toBe(true)
  act(() => {
    dark = true
    changes.dispatchEvent(new Event('change'))
  })
  fireEvent.click(screen.getByRole('button', { name: 'dark' }))
  expect(storage.setItem).toHaveBeenCalledWith('theme', 'light')
  expect(document.documentElement.classList.contains('light')).toBe(true)
})

it('can switch themes even without browser storage', () => {
  dark = true
  vi.stubGlobal('localStorage', {
    getItem: () => {
      throw Error('unavailable')
    },
    setItem: () => {
      throw Error('unavailable')
    },
  })
  render(
    <ThemeProvider>
      <Toggle />
    </ThemeProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'dark' }))
  expect(document.documentElement.classList.contains('light')).toBe(true)
})
