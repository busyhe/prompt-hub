import { memo } from 'react'
import { Link } from '@tanstack/react-router'
import { Badge } from '@workspace/ui/components/badge'
import type { PromptItem } from '@/lib/prompts/types'
import { MediaPreview } from './media-preview'
import { CopyPromptButton, ShareButton } from './copy-button'
import { TypeBadgeContent } from './type-meta'

export const PromptCard = memo(function PromptCard({ item }: { item: PromptItem }) {
  return (
    <div className="group relative isolate flex min-w-0 break-inside-avoid flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs transition-shadow duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to="/p/$id"
        params={{ id: item.id }}
        preload={false}
        state={{ fromPromptWall: true }}
        aria-label={item.title}
        className="absolute inset-0 z-[1] rounded-xl outline-none focus-visible:ring-inset focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />

      <MediaPreview item={item} key={item.media[0]?.url} />

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1">
            <TypeBadgeContent type={item.type} />
          </Badge>
          {item.model && <span className="truncate text-xs text-muted-foreground">{item.model}</span>}
        </div>

        <h3 className="text-base font-semibold leading-snug [overflow-wrap:anywhere]">{item.title}</h3>

        {item.description && (
          <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs leading-relaxed text-muted-foreground">
            {item.description}
          </p>
        )}

        <div className="rounded-md bg-muted/60 p-2.5">
          <pre className="line-clamp-4 whitespace-pre-wrap font-mono text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
            {item.prompt}
          </pre>
        </div>

        {item.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="max-w-full truncate rounded-sm bg-accent px-1.5 py-0.5 text-[10px] text-accent-foreground/80"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="relative z-10 mt-auto flex flex-wrap items-center justify-between gap-1 pt-1">
          <CopyPromptButton text={item.prompt} className="h-10 px-3 sm:h-9 text-xs" />
          <ShareButton id={item.id} title={item.title} className="h-10 px-3 sm:h-9 text-xs" />
        </div>
      </div>
    </div>
  )
})
