import { useRef, useState } from 'react'
import { ExternalLink, ImageOff, Play } from 'lucide-react'
import { mediaKind, webUrl } from '@/lib/prompts/media'
import type { PromptItem } from '@/lib/prompts/types'

export function MediaPreview({ item }: { item: PromptItem }) {
  const [failedUrl, setFailedUrl] = useState<string>()
  const hoverPlayback = useRef(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const media = item.media[0]
  if (!media) return null

  const kind = mediaKind(media, item.type)
  const label = media.name || item.title
  const onError = () => setFailedUrl(media.url)

  if (failedUrl === media.url) {
    return (
      <div
        role="status"
        className="pointer-events-none flex items-center justify-center gap-2 bg-muted/50 p-5 text-xs text-muted-foreground"
      >
        <ImageOff className="size-4" />
        预览加载失败，仍可查看提示词
      </div>
    )
  }

  if (kind === 'video') {
    const poster = item.media.find((entry) => mediaKind(entry, item.type) === 'image')
    return (
      <div
        className="relative z-10 aspect-video bg-muted"
        onPointerEnter={(event) => {
          const video = videoRef.current
          if (
            event.pointerType !== 'mouse' ||
            !video?.paused ||
            !video.muted ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
          )
            return
          hoverPlayback.current = true
          void video.play().catch(() => {
            hoverPlayback.current = false
          })
        }}
        onPointerDown={() => {
          hoverPlayback.current = false
        }}
        onKeyDown={() => {
          hoverPlayback.current = false
        }}
        onPointerLeave={() => {
          if (hoverPlayback.current) videoRef.current?.pause()
          hoverPlayback.current = false
        }}
      >
        <video
          ref={videoRef}
          src={media.url}
          aria-label={label}
          className="absolute inset-0 size-full object-cover"
          muted
          loop
          playsInline
          controls={started}
          preload="none"
          onPlaying={() => setStarted(true)}
          onError={onError}
        />
        {!started && (
          <button
            type="button"
            aria-label={'播放视频 · ' + label}
            className="absolute inset-0 grid size-full cursor-pointer place-items-center overflow-hidden bg-linear-to-br from-slate-950 via-slate-800 to-indigo-950 text-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            onClick={() => {
              hoverPlayback.current = false
              void videoRef.current?.play().catch(onError)
            }}
          >
            {poster && (
              <img
                src={poster.url}
                loading="lazy"
                decoding="async"
                alt=""
                className="pointer-events-none absolute inset-0 size-full object-cover opacity-75"
                onError={(e) => {
                  e.currentTarget.hidden = true
                }}
              />
            )}
            <span className="pointer-events-none relative grid size-12 place-items-center rounded-full border border-white/40 bg-white/15 backdrop-blur-sm">
              <Play className="ml-0.5 size-5 fill-current" />
            </span>
          </button>
        )}
      </div>
    )
  }

  if (kind === 'audio') {
    return (
      <div className="bg-muted/50 px-4 py-3">
        <audio
          src={media.url}
          aria-label={label}
          controls
          className="relative z-10 h-10 w-full"
          preload="none"
          onError={onError}
        />
      </div>
    )
  }

  const hostname = item.type === 'webpage' ? webUrl(item.link)?.hostname : null
  return (
    <div className="pointer-events-none relative overflow-hidden bg-muted">
      <img
        src={media.url}
        alt={label}
        loading="lazy"
        decoding="async"
        onError={onError}
        ref={(node) => {
          if (node?.complete && !node.naturalWidth) onError()
        }}
        className="aspect-video w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.02]"
      />
      {hostname && (
        <span className="absolute bottom-2 right-2 inline-flex max-w-[90%] items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
          <ExternalLink className="size-2.5 shrink-0" />
          <span className="truncate">{hostname}</span>
        </span>
      )}
    </div>
  )
}
