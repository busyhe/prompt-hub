import { createServerFn } from '@tanstack/react-start'
import { fetchPromptById, fetchPrompts } from '@/lib/prompts/notion'

export const getPrompts = createServerFn({ method: 'GET' }).handler(async () => {
  return fetchPrompts()
})

export const getPrompt = createServerFn({ method: 'GET' })
  .validator((id: string) => (typeof id === 'string' ? id : ''))
  .handler(async ({ data }) => {
    return fetchPromptById(data)
  })
