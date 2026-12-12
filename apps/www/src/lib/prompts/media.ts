import type { PromptItem, PromptMedia } from './types'

export function mediaKind(media: PromptMedia, type: PromptItem['type']) {
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(media.url)) return 'video'
  if (/\.(mp3|wav|ogg|m4a|flac)(\?|#|$)/i.test(media.url)) return 'audio'
  if (/\.(png|jpe?g|webp|gif|avif|svg)(\?|#|$)/i.test(media.url)) return 'image'
  return type === 'video' || type === 'audio' ? type : 'image'
}

export function webUrl(value: string | null | undefined) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url
  } catch {
    // A broken optional link shouldn't prevent the rest of the wall from rendering.
  }
  return undefined
}
