import { useMemo, useRef } from 'react'
import { ChevronDown, Search, X } from 'lucide-react'
import { Input } from '@workspace/ui/components/input'
import { Button } from '@workspace/ui/components/button'
import { cn } from '@workspace/ui/lib/utils'
import { buildPromptIndex, filterPrompts, PAGE_SIZE, type PromptFilters } from '@/lib/prompts/search'
import { PROMPT_TYPES, type PromptItem } from '@/lib/prompts/types'
import { PromptCard } from './prompt-card'
import { TypeBadgeContent } from './type-meta'

interface WallProps {
  items: PromptItem[]
  filters: PromptFilters
  onChange: (filters: PromptFilters) => void
}

export function PromptWall({ items, filters, onChange }: WallProps) {
  const input = useRef<HTMLInputElement>(null)
  const index = useMemo(() => buildPromptIndex(items), [items])
  const { q, tag, model, type, shown = PAGE_SIZE } = filters
  const results = useMemo(() => filterPrompts(index, { q, tag, model, type }), [index, q, tag, model, type])
  const visible = Math.min(shown, results.length)
  const active = Boolean(q || tag || model || type)

  function update(next: PromptFilters) {
    onChange({ ...filters, ...next, shown: undefined })
  }
  function clearSearch() {
    update({ q: undefined })
    input.current?.focus()
  }

  if (!items.length) {
    return (
      <p role="status" className="py-20 text-center text-sm text-muted-foreground">
        还没有已发布的 Prompt
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div role="search" aria-label="筛选 Prompt" className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={input}
              aria-label="搜索 Prompt"
              value={q ?? ''}
              maxLength={200}
              onChange={(e) => update({ q: e.target.value || undefined })}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && !e.nativeEvent.isComposing) clearSearch()
              }}
              placeholder="搜索标题、模型、标签或提示词"
              className="h-11 rounded-xl pr-10 pl-10 shadow-xs"
            />
            {q && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-1/2 right-1 size-9 -translate-y-1/2 rounded-lg"
                onClick={clearSearch}
              >
                <X className="size-4" />
                <span className="sr-only">清空搜索</span>
              </Button>
            )}
          </div>
          <div className="flex min-w-0 gap-2 empty:hidden">
            <FilterSelect label="标签" options={index.tags} value={tag} onChange={(tag) => update({ tag })} />
            <FilterSelect label="模型" options={index.models} value={model} onChange={(model) => update({ model })} />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="提示词类型">
          <FilterChip count={items.length} active={!type} onClick={() => update({ type: undefined })}>
            全部
          </FilterChip>
          {PROMPT_TYPES.map((t) => {
            const count = index.counts.get(t)
            return count ? (
              <FilterChip
                key={t}
                count={count}
                active={type === t}
                onClick={() => update({ type: type === t ? undefined : t })}
              >
                <TypeBadgeContent type={t} />
              </FilterChip>
            ) : null
          })}
        </div>
      </div>

      <div className="flex min-h-9 items-center justify-between gap-2 border-b pb-3 text-sm text-muted-foreground">
        <h2 aria-live="polite" className="tabular-nums">
          {active ? '匹配' : '共'} <strong className="font-semibold text-foreground">{results.length}</strong> 条 Prompt
          {visible < results.length && <span> · 已显示 {visible} 条</span>}
        </h2>
        {active && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange({})}>
            清除筛选条件
          </Button>
        )}
      </div>

      {/* Keep earlier masonry columns stable when appending another batch. */}
      {Array.from({ length: Math.ceil(visible / PAGE_SIZE) }, (_, page) => (
        <div key={page} className="columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3 xl:columns-4">
          {results.slice(page * PAGE_SIZE, Math.min(visible, (page + 1) * PAGE_SIZE)).map((item) => (
            <PromptCard key={item.id} item={item} />
          ))}
        </div>
      ))}
      {visible < results.length && (
        <Button
          type="button"
          variant="outline"
          className="mx-auto h-11 rounded-full px-6"
          onClick={() => onChange({ ...filters, shown: shown + PAGE_SIZE })}
        >
          加载更多 <ChevronDown className="size-4" />
        </Button>
      )}
      {!results.length && (
        <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
          <Search className="size-7 opacity-50" />
          <p className="text-sm">没有找到匹配的 Prompt</p>
          <p className="text-xs">试试其他关键词，或减少筛选条件。</p>
        </div>
      )}
    </div>
  )
}

function FilterSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: string[]
  value?: string
  onChange: (value?: string) => void
}) {
  if (!options.length && !value) return null
  return (
    <label className="relative min-w-0 flex-1 sm:w-32">
      <span className="sr-only">按{label}筛选</span>
      <select
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || undefined)}
        className="h-11 w-full cursor-pointer appearance-none truncate rounded-xl border border-input bg-background pr-8 pl-3 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <option value="">全部{label}</option>
        {value && !options.includes(value) && <option value={value}>{value}</option>}
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
    </label>
  )
}

function FilterChip({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean
  count: number
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-3.5',
        active
          ? 'border-foreground bg-foreground text-background'
          : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground',
      )}
    >
      {children}
      <span className="text-[11px] tabular-nums opacity-75">{count}</span>
    </button>
  )
}
